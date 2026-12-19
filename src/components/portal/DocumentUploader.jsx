import { useRef } from 'react';
import PropTypes from 'prop-types';
import Icon from '../ui/Icon';
import Badge from '../ui/Badge';
import { cx } from '../../utils/format';

const ACCEPT = 'application/pdf,image/jpeg,image/png';
const MAX_BYTES = 10 * 1024 * 1024;

/**
 * Upload list for compliance documents. One row per document type, plus an
 * "upload all at once" picker that files are assigned from (Martin, Q42).
 *
 * @param {Object} props
 * @param {{value: string, label: string, required: boolean, hint?: string}[]} props.types
 * @param {Record<string, File|{name: string, status?: string}>} props.files Chosen files by type
 * @param {(type: string, file: File) => void} props.onPick
 * @param {(type: string) => void} [props.onRemove]
 * @param {Record<string, string>} [props.errors]
 */
export default function DocumentUploader({ types, files, onPick, onRemove, errors = {} }) {
  const inputs = useRef({});
  const bulk = useRef(null);

  /** Assigns bulk-picked files to empty slots, required ones first, in order. */
  const pickAll = (list) => {
    const empty = types.filter((t) => !files[t.value]);
    [...list].filter((f) => f.size <= MAX_BYTES).forEach((f, i) => empty[i] && onPick(empty[i].value, f));
  };

  return (
    <div className="space-y-sm">
      <button type="button" onClick={() => bulk.current?.click()} className="w-full flex items-center justify-center gap-sm rounded-md border-2 border-dashed border-border px-lg py-lg font-body text-body-sm text-logo-slate hover:border-primary hover:text-primary transition-colors duration-state-change">
        <Icon name="upload_file" className="text-title-md" />Upload all documents at once (PDF, JPG or PNG, up to 10 MB each)
      </button>
      <input ref={bulk} type="file" accept={ACCEPT} multiple hidden onChange={(e) => { pickAll(e.target.files); e.target.value = ''; }} />
      <ul className="divide-y divide-border rounded-md border border-border">
        {types.map((t) => {
          const f = files[t.value];
          return (
            <li key={t.value} className="flex flex-col sm:flex-row sm:items-center gap-sm px-lg py-md">
              <div className="flex-1 min-w-0">
                <p className="font-body text-body-sm text-on-surface">{t.label} {t.required ? <span className="text-error" aria-label="required">*</span> : <span className="text-logo-slate">(optional)</span>}</p>
                {t.hint && <p className="font-label text-label text-logo-slate">{t.hint}</p>}
                {f && <p className="font-label text-label text-primary truncate flex items-center gap-xs"><Icon name="description" className="text-body" />{f.name}{f.status && <Badge tone={f.status === 'Approved' ? 'success' : 'muted'} size="sm" className="ml-xs">{f.status}</Badge>}</p>}
                {errors[t.value] && <p className="font-label text-label text-error">{errors[t.value]}</p>}
              </div>
              <div className="flex gap-sm">
                <button type="button" onClick={() => inputs.current[t.value]?.click()} className={cx('rounded-full border px-md py-xs font-navigation text-navigation', f ? 'border-border text-on-surface' : 'border-primary text-primary')}>{f ? 'Replace' : 'Choose file'}</button>
                {f && onRemove && <button type="button" onClick={() => onRemove(t.value)} aria-label={`Remove ${t.label}`} className="w-8 h-8 inline-flex items-center justify-center rounded-full text-logo-slate hover:text-error"><Icon name="close" /></button>}
              </div>
              <input ref={(el) => { inputs.current[t.value] = el; }} type="file" accept={ACCEPT} hidden onChange={(e) => { const x = e.target.files[0]; if (x && x.size <= MAX_BYTES) onPick(t.value, x); e.target.value = ''; }} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

DocumentUploader.propTypes = {
  types: PropTypes.arrayOf(PropTypes.shape({ value: PropTypes.string.isRequired, label: PropTypes.string.isRequired, required: PropTypes.bool, hint: PropTypes.string })).isRequired,
  files: PropTypes.object.isRequired,
  onPick: PropTypes.func.isRequired,
  onRemove: PropTypes.func,
  errors: PropTypes.object,
};
