import { useState } from 'react';
import PropTypes from 'prop-types';
import Modal from '../ui/Modal';
import Field from '../ui/Field';
import Button from '../ui/Button';

/** The form inside ReasonModal; mounted fresh each time the modal opens, so it starts empty. */
function ReasonForm({ description, options, confirmLabel, tone, onClose, onConfirm, busy }) {
  const [choice, setChoice] = useState(options?.[0] ?? '');
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');

  const submit = (e) => {
    e.preventDefault();
    const reason = options ? [choice, note.trim()].filter(Boolean).join(': ') : note.trim();
    if (!reason || reason.length < 3) { setErr('Please give a reason.'); return; }
    onConfirm(reason);
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-lg">
      {description && <p className="font-body text-body-sm text-logo-slate">{description}</p>}
      {options && (
        <Field as="select" label="Reason" value={choice} onChange={(e) => setChoice(e.target.value)}>
          {options.map((o) => <option key={o}>{o}</option>)}
        </Field>
      )}
      <Field as="textarea" rows={3} label={options ? 'Note (optional)' : 'Reason'} value={note} onChange={(e) => { setNote(e.target.value); setErr(''); }} error={err} autoFocus />
      <div className="flex justify-end gap-sm">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button type="submit" variant={tone === 'danger' ? 'danger' : 'primary'} loading={busy}>{confirmLabel}</Button>
      </div>
    </form>
  );
}

/**
 * Asks for a reason before a decline / reject / suspend action. With `options`
 * it shows a picker plus an optional note; otherwise a required text box.
 */
export default function ReasonModal({ open, onClose, title, description, confirmLabel = 'Confirm', tone = 'danger', options, onConfirm, busy = false }) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      {open && <ReasonForm description={description} options={options} confirmLabel={confirmLabel} tone={tone} onClose={onClose} onConfirm={onConfirm} busy={busy} />}
    </Modal>
  );
}

const shared = {
  description: PropTypes.node,
  confirmLabel: PropTypes.string,
  tone: PropTypes.oneOf(['danger', 'primary']),
  options: PropTypes.arrayOf(PropTypes.string),
  onConfirm: PropTypes.func.isRequired,
  busy: PropTypes.bool,
};
ReasonForm.propTypes = { ...shared, onClose: PropTypes.func.isRequired };
ReasonModal.propTypes = { ...shared, open: PropTypes.bool.isRequired, onClose: PropTypes.func.isRequired, title: PropTypes.string.isRequired };
