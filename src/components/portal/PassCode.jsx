import PropTypes from 'prop-types';

/**
 * Decorative pass graphic with a large code (collection PIN or return code).
 * The pattern is not a scannable QR: staff key in the code or scan the real QR
 * from the SMS/email. TODO: render a real QR (e.g. qrcode lib) once the backend issues tokens.
 */
export default function PassCode({ code, label }) {
  // Deterministic block pattern from the code so each pass looks distinct.
  const cells = Array.from({ length: 81 }, (_, i) => (code.charCodeAt(i % code.length) * (i + 7)) % 3 === 0);
  return (
    <div className="flex flex-col items-center gap-md">
      <div className="grid grid-cols-9 gap-[2px] p-sm bg-surface rounded-md border border-border w-36 h-36" aria-hidden="true">
        {cells.map((on, i) => <span key={i} className={on ? 'bg-secondary rounded-[1px]' : ''} />)}
      </div>
      <div className="text-center">
        <p className="font-label text-label text-logo-slate">{label}</p>
        <p className="font-title text-section-display text-on-surface tabular-nums tracking-[0.12em]">{code}</p>
      </div>
    </div>
  );
}

PassCode.propTypes = { code: PropTypes.string.isRequired, label: PropTypes.string.isRequired };
