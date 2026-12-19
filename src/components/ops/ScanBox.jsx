import { useRef, useState } from 'react';
import PropTypes from 'prop-types';
import Icon from '../ui/Icon';
import Spinner from '../ui/Spinner';
import { cx } from '../../utils/format';

/**
 * Big scan field for barcode scanners (which type the code and press Enter) and for typing
 * on a phone. Clears and refocuses after every scan. `onScan` returns a promise; a rejected
 * promise shows its message in red. `samples` are test codes shown in development builds only.
 */
export default function ScanBox({ label, placeholder = 'Scan or type the code', onScan, samples, autoFocus = true, inputMode = 'text', submitLabel = 'Enter' }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const ref = useRef(null);

  const submit = async (value = code) => {
    const v = value.trim();
    if (!v || busy) return;
    setBusy(true);
    try {
      const msg = await onScan(v);
      setResult(msg ? { tone: 'ok', text: msg } : null);
      setCode('');
    } catch (err) {
      setResult({ tone: 'error', text: err.message });
      ref.current?.select();
    } finally {
      setBusy(false);
      ref.current?.focus();
    }
  };

  return (
    <div className="space-y-sm">
      <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="flex items-stretch gap-sm">
        <label className="flex-1 min-w-0">
          <span className="block font-label text-label text-logo-slate mb-xs">{label}</span>
          <span className="flex items-center gap-sm h-14 rounded-md border-2 border-secondary bg-surface px-md focus-within:border-primary">
            <Icon name="qr_code_scanner" className="text-primary" />
            <input ref={ref} value={code} onChange={(e) => { setCode(e.target.value); setResult(null); }} placeholder={placeholder} autoFocus={autoFocus} inputMode={inputMode}
              autoComplete="off" autoCapitalize="characters" spellCheck={false} className="flex-1 min-w-0 bg-transparent font-body text-body-medium tracking-wide outline-none uppercase placeholder:normal-case" />
          </span>
        </label>
        <button type="submit" disabled={busy || !code.trim()} className="self-end h-14 min-w-[88px] rounded-md bg-primary px-lg text-on-primary font-body text-body-medium disabled:opacity-50 hover:bg-secondary inline-flex items-center justify-center">
          {busy ? <Spinner /> : submitLabel}
        </button>
      </form>
      <div aria-live="assertive" className="min-h-[1.5rem]">
        {result && (
          <p className={cx('flex items-start gap-xs rounded-md px-md py-sm font-body text-body-sm animate-fade-in', result.tone === 'ok' ? 'bg-[#E7F5EE] text-success' : 'bg-[#FDECEC] text-error')}>
            <Icon name={result.tone === 'ok' ? 'check_circle' : 'error'} className="shrink-0" />{result.text}
          </p>
        )}
      </div>
      {import.meta.env.DEV && samples?.length > 0 && (
        <p className="flex flex-wrap items-center gap-xs font-label text-label text-logo-slate">
          <span>Test codes (dev only):</span>
          {samples.map((s) => <button key={s} type="button" onClick={() => submit(s)} className="rounded-full border border-border px-sm py-[2px] hover:bg-muted">{s}</button>)}
        </p>
      )}
    </div>
  );
}

ScanBox.propTypes = {
  label: PropTypes.string.isRequired,
  placeholder: PropTypes.string,
  onScan: PropTypes.func.isRequired,
  samples: PropTypes.arrayOf(PropTypes.string),
  autoFocus: PropTypes.bool,
  inputMode: PropTypes.string,
  submitLabel: PropTypes.string,
};
