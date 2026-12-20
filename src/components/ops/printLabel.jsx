import { renderToStaticMarkup } from 'react-dom/server';
import Barcode from './Barcode';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Opens the browser print dialog with a parcel label: tracking barcode, order, destination and weight. */
export function printParcelLabel(p) {
  const w = window.open('', '_blank', 'width=480,height=640');
  if (!w) return false;
  const svg = renderToStaticMarkup(<Barcode value={p.trackingNumber} height={90} unit={2} />);
  const dest = p.destination?.type === 'RETAIL_POINT' ? `Retail Point: ${p.destination.name}, ${p.destination.city ?? ''}` : `Home delivery: ${p.destination?.city ?? ''}${p.destination?.province ? `, ${p.destination.province}` : ''}`;
  w.document.write(`<!doctype html><html><head><title>Label ${esc(p.trackingNumber)}</title><style>
    body{font-family:Inter,Arial,sans-serif;margin:0;padding:16px}
    .label{border:2px solid #000;padding:14px;width:100mm}
    h1{font-size:20px;margin:0 0 6px} p{margin:2px 0;font-size:14px} svg{width:100%;height:auto;margin:10px 0}
    .big{font-size:18px;font-weight:700}
    @media print{body{padding:0}}
  </style></head><body><div class="label">
    <h1>Martify</h1>
    <p class="big">${esc(p.trackingNumber)}</p>
    ${svg}
    <p>Order ${esc(p.orderNumber)} · Parcel ${esc(p.subOrderNumber)}</p>
    <p>${esc(dest)}</p>
    <p>${p.packedWeightKg ? `${esc(p.packedWeightKg)} kg` : ''} ${p.packageCount ? `· ${esc(p.packageCount)} package(s)` : ''}</p>
    <p>From: ${esc(p.warehouse?.name)}</p>
  </div><script>window.onload=function(){window.print();}</script></body></html>`);
  w.document.close();
  return true;
}
