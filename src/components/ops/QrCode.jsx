import PropTypes from 'prop-types';
import qrcode from 'qrcode-generator';

/** A QR code drawn as SVG in the browser (no outside service). */
export default function QrCode({ text, size = 176, label = 'QR code' }) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  const cells = [];
  for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) if (qr.isDark(y, x)) cells.push(<rect key={`${x}-${y}`} x={x + 2} y={y + 2} width="1.02" height="1.02" />);
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${n + 4} ${n + 4}`} width={size} height={size} className="bg-white rounded-sm" shapeRendering="crispEdges">
      <rect width={n + 4} height={n + 4} fill="#fff" />
      <g fill="#000">{cells}</g>
    </svg>
  );
}
QrCode.propTypes = { text: PropTypes.string.isRequired, size: PropTypes.number, label: PropTypes.string };
