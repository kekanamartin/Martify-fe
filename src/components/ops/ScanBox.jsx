import { useEffect, useRef, useState } from 'react';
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
  const [waiting, setWaiting] = useState(0);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState([]);
  // Newest first, at most 5, so a failed scan in the middle of a fast run is still visible.
  const addResult = (r) => setResults((list) => [r, ...list].slice(0, 5));
  const ref = useRef(null);
  const queue = useRef([]);
  const running = useRef(false);
  const onScanRef = useRef(onScan);
  useEffect(() => { onScanRef.current = onScan; });

  // A handheld scanner can send the next code while the last one is still being checked. Every code goes
  // into a queue and is checked in order, so no scan is lost. The field never locks while it waits.
  const drain = async () => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    let failed = null;
    setResults([]);
    while (queue.current.length) {
      const v = queue.current.shift();
      setWaiting(queue.current.length);
      try {
        const msg = await onScanRef.current(v);
        failed = null;
        if (msg) addResult({ tone: 'ok', text: msg });
      } catch (err) {
        failed = v;
        addResult({ tone: 'error', text: err.message.includes(v) ? err.message : `${v}: ${err.message}` });
      }
    }
    running.current = false;
    setBusy(false);
    setWaiting(0);
    // After a failed code, put it back in an empty field (selected) so a typing slip can be corrected.
    if (failed) setCode((c) => (c ? c : failed));
    requestAnimationFrame(() => { ref.current?.focus(); if (failed) ref.current?.select(); });
  };

  const submit = (value) => {
    const v = (typeof value === 'string' ? value : ref.current?.value ?? code).trim();
    if (!v) return;
    queue.current.push(v);
    setWaiting(queue.current.length);
    setCode('');
    if (ref.current) ref.current.value = '';
    drain();
  };

  return (
    <div className="space-y-sm">
      <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="flex items-stretch gap-sm">
        <label className="flex-1 min-w-0">
          <span className="block font-label text-label text-logo-slate mb-xs">{label}</span>
          <span className="flex items-center gap-sm h-14 rounded-md border-2 border-secondary bg-surface px-md focus-within:border-primary">
            <Icon name="qr_code_scanner" className="text-primary" />
            <input ref={ref} value={code} onChange={(e) => { setCode(e.target.value); if (!running.current) setResults([]); }} placeholder={placeholder} autoFocus={autoFocus} inputMode={inputMode}
              autoComplete="off" autoCapitalize="characters" spellCheck={false} className="flex-1 min-w-0 bg-transparent font-body text-body-medium tracking-wide outline-none uppercase placeholder:normal-case" />
          </span>
        </label>
        <button type="submit" disabled={!code.trim()} className="self-end h-14 min-w-[88px] rounded-md bg-primary px-lg text-on-primary font-body text-body-medium disabled:opacity-50 hover:bg-secondary inline-flex items-center justify-center">
          {busy && !code.trim() ? <Spinner /> : submitLabel}
        </button>
      </form>
      <div aria-live="assertive" className="min-h-[1.5rem]">
        {waiting > 0 && <p className="font-label text-label text-logo-slate">{waiting} more {waiting === 1 ? 'scan' : 'scans'} waiting…</p>}
        {results.map((result, i) => (
          <p key={`${i}-${result.text}`} className={cx('flex items-start gap-xs rounded-md px-md py-sm mb-xs font-body text-body-sm animate-fade-in', result.tone === 'ok' ? 'bg-[#E7F5EE] text-success' : 'bg-[#FDECEC] text-error')}>
            <Icon name={result.tone === 'ok' ? 'check_circle' : 'error'} className="shrink-0" />{result.text}
          </p>
        ))}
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
