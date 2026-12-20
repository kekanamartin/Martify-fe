import PropTypes from 'prop-types';

/** Code 128 B bar widths for a text (start, data, checksum, stop). Same encoder as the backend label PDFs. */
const PATTERNS = ['212222','222122','222221','121223','121322','131222','122213','122312','132212','221213','221312','231212','112232','122132','122231','113222','123122','123221','223211','221132','221231','213212','223112','312131','311222','321122','321221','312212','322112','322211','212123','212321','232121','111323','131123','131321','112313','132113','132311','211313','231113','231311','112133','112331','132131','113123','113321','133121','313121','211331','231131','213113','213311','213131','311123','311321','331121','312113','312311','332111','314111','221411','431111','111224','111422','121124','121421','141122','141221','112214','112412','122114','122411','142112','142211','241211','221114','413111','241112','134111','111242','121142','121241','114212','124112','124211','411212','421112','421211','212141','214121','412121','111143','111341','131141','114113','114311','411113','411311','113141','114131','311141','411131','211412','211214','211232','2331112'];

export function code128(text) {
  const values = [104, ...[...text].map((c) => c.charCodeAt(0) - 32)];
  const sum = values.reduce((n, v, i) => n + v * (i === 0 ? 1 : i), 0);
  values.push(sum % 103, 106);
  return values.flatMap((v) => [...PATTERNS[v]].map(Number));
}

/** A printable Code 128 barcode as SVG, with the code underneath. */
export default function Barcode({ value, height = 56, unit = 2, showText = true }) {
  const printable = /^[\x20-\x7e]+$/.test(value ?? '');
  if (!printable) return null;
  const mods = code128(value);
  const total = mods.reduce((n, m) => n + m, 0);
  let x = 10;
  const bars = [];
  mods.forEach((m, i) => {
    if (i % 2 === 0) bars.push(<rect key={i} x={x} y={0} width={m * unit} height={height} fill="#000" />);
    x += m * unit;
  });
  return (
    <svg role="img" aria-label={`Barcode ${value}`} viewBox={`0 0 ${total * unit + 20} ${height + (showText ? 18 : 0)}`} className="w-full max-w-xs h-auto bg-white">
      {bars}
      {showText && <text x={(total * unit + 20) / 2} y={height + 14} textAnchor="middle" fontFamily="monospace" fontSize="13">{value}</text>}
    </svg>
  );
}

Barcode.propTypes = { value: PropTypes.string.isRequired, height: PropTypes.number, unit: PropTypes.number, showText: PropTypes.bool };
