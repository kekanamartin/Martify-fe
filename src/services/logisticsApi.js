/**
 * Module 3 API calls: warehouses, stock, inbound shipments, transfers, picking, distribution
 * centres, Retail Points, drivers, returns, Shipday tools and inventory reports.
 * Every function returns the JSON described in backend/docs/api-module-3.md.
 */
import { http } from './http';
import { downloadFile } from './shopApi';

const enc = encodeURIComponent;
export { downloadFile };

export const wh = {
  me: () => http.get('/warehouse/me'),
  stock: (params) => http.get('/warehouse/stock', params),
  movements: (params) => http.get('/warehouse/movements', params),
  adjust: (body) => http.post('/warehouse/stock/adjust', body),
  locations: (params) => http.get('/warehouse/locations', params),
  addLocation: (body) => http.post('/warehouse/locations', body),
  updateLocation: (id, body) => http.patch(`/warehouse/locations/${enc(id)}`, body),
  labels: (params) => downloadFile('/warehouse/labels.pdf', params, 'martify-labels.pdf'),
  inbound: (params) => http.get('/warehouse/inbound', params),
  inboundOne: (id) => http.get(`/warehouse/inbound/${enc(id)}`),
  inboundStart: (id) => http.post(`/warehouse/inbound/${enc(id)}/start`),
  inboundScan: (id, body) => http.post(`/warehouse/inbound/${enc(id)}/scan`, body),
  inboundComplete: (id, body = {}) => http.post(`/warehouse/inbound/${enc(id)}/complete`, body),
  transfers: (params) => http.get('/warehouse/transfers', params),
  transfer: (id) => http.get(`/warehouse/transfers/${enc(id)}`),
  transferRequest: (body) => http.post('/warehouse/transfers', body),
  transferAction: (id, action, body = {}) => http.post(`/warehouse/transfers/${enc(id)}/${action}`, body),
  parcels: (params) => http.get('/warehouse/parcels', params),
  parcel: (id) => http.get(`/warehouse/parcels/${enc(id)}`),
  pickList: (id) => http.get(`/warehouse/parcels/${enc(id)}/pick-list`),
  startPick: (id) => http.post(`/warehouse/parcels/${enc(id)}/start-pick`),
  pickScan: (id, body) => http.post(`/warehouse/parcels/${enc(id)}/pick-scan`, body),
  pack: (id, body) => http.post(`/warehouse/parcels/${enc(id)}/pack`, body),
  dispatch: (id, body = {}) => http.post(`/warehouse/parcels/${enc(id)}/dispatch`, body),
  manifests: (params) => http.get('/warehouse/manifests', params),
  sealManifest: (id) => http.post(`/warehouse/manifests/${enc(id)}/seal`),
  returns: (params) => http.get('/warehouse/returns', params),
  receiveReturn: (id, body) => http.post(`/warehouse/returns/${enc(id)}/receive`, body),
};

export const vendorIn = {
  warehouses: () => http.get('/vendor/warehouses'),
  list: (params) => http.get('/vendor/inbound-shipments', params),
  one: (id) => http.get(`/vendor/inbound-shipments/${enc(id)}`),
  create: (body) => http.post('/vendor/inbound-shipments', body),
  cancel: (id) => http.post(`/vendor/inbound-shipments/${enc(id)}/cancel`),
  labels: (id, copies) => downloadFile(`/vendor/inbound-shipments/${enc(id)}/labels.pdf`, { copies }, 'inbound-labels.pdf'),
};

export const dc = {
  me: () => http.get('/dc/me'),
  parcels: (params) => http.get('/dc/parcels', params),
  scanIn: (body) => http.post('/dc/scan-in', body),
  allocate: (id, body = {}) => http.post(`/dc/parcels/${enc(id)}/allocate`, body),
  manifests: (params) => http.get('/dc/manifests', params),
  manifest: (id) => http.get(`/dc/manifests/${enc(id)}`),
  dispatchManifest: (id, body = {}) => http.post(`/dc/manifests/${enc(id)}/dispatch`, body),
  completeManifest: (id) => http.post(`/dc/manifests/${enc(id)}/complete`),
  discrepancies: (params) => http.get('/dc/discrepancies', params),
  resolve: (id, note) => http.post(`/dc/discrepancies/${enc(id)}/resolve`, { note }),
  returns: (params) => http.get('/dc/returns', params),
  performance: (params) => http.get('/dc/performance', params),
};

export const rp = {
  me: () => http.get('/retailpoint/me'),
  parcels: (params) => http.get('/retailpoint/parcels', params),
  receive: (body) => http.post('/retailpoint/receive', body),
  ready: (id) => http.post(`/retailpoint/parcels/${enc(id)}/ready`),
  resend: (id) => http.post(`/retailpoint/parcels/${enc(id)}/resend-code`),
  collect: (body) => http.post('/retailpoint/collect', body),
  returnParcel: (id) => http.post(`/retailpoint/parcels/${enc(id)}/return`),
  manifests: () => http.get('/retailpoint/manifests'),
  completeManifest: (id) => http.post(`/retailpoint/manifests/${enc(id)}/complete`),
  discrepancies: () => http.get('/retailpoint/discrepancies'),
  resolve: (id, note) => http.post(`/retailpoint/discrepancies/${enc(id)}/resolve`, { note }),
  fees: (params) => http.get('/retailpoint/fees', params),
  returns: () => http.get('/retailpoint/returns'),
  dropOff: (reference) => http.post('/retailpoint/returns/dropoff', { reference }),
};

export const driver = {
  tasks: (params) => http.get('/driver/tasks', params),
  task: (id) => http.get(`/driver/tasks/${enc(id)}`),
  accept: (id) => http.post(`/driver/tasks/${enc(id)}/accept`),
  pickup: (id) => http.post(`/driver/tasks/${enc(id)}/pickup`),
  start: (id) => http.post(`/driver/tasks/${enc(id)}/start`),
  complete: (id, body) => http.post(`/driver/tasks/${enc(id)}/complete`, body),
  fail: (id, reason) => http.post(`/driver/tasks/${enc(id)}/fail`, { reason }),
};

export const customerLogistics = {
  collection: (tracking) => http.get(`/account/parcels/${enc(tracking)}/collection`),
  resendCode: (tracking) => http.post(`/account/parcels/${enc(tracking)}/collection-code`),
  eligibility: (sub) => http.get(`/account/returns/eligibility/${enc(sub)}`),
  createReturn: (body) => http.post('/account/returns', body),
  returns: (params) => http.get('/account/returns', params),
  returnOne: (ref) => http.get(`/account/returns/${enc(ref)}`),
  cancelReturn: (ref) => http.post(`/account/returns/${enc(ref)}/cancel`),
};

export const adminLogistics = {
  overview: () => http.get('/admin/logistics/overview'),
  shipments: (params) => http.get('/admin/logistics/shipments', params),
  shipment: (id) => http.get(`/admin/logistics/shipments/${enc(id)}`),
  drivers: () => http.get('/admin/logistics/drivers'),
  assign: (id, driverId) => http.post(`/admin/logistics/shipments/${enc(id)}/assign`, { driverId }),
  send: (id) => http.post(`/admin/logistics/shipments/${enc(id)}/send`),
  cancel: (id) => http.post(`/admin/logistics/shipments/${enc(id)}/cancel`),
  parcelEvents: (id) => http.get(`/admin/logistics/parcels/${enc(id)}/events`),
  webhookEvents: (params) => http.get('/admin/logistics/webhook-events', params),
  discrepancies: (params) => http.get('/admin/logistics/discrepancies', params),
  dcPerformance: (params) => http.get('/admin/logistics/dc-performance', params),
  simAdvance: (id) => http.post(`/admin/logistics/simulator/shipments/${enc(id)}/advance`),
  simFail: (id, reason) => http.post(`/admin/logistics/simulator/shipments/${enc(id)}/fail`, { reason }),
  warehouses: () => http.get('/admin/warehouses'),
  setWarehouseActive: (id, active) => http.patch(`/admin/logistics/warehouses/${enc(id)}`, { active }),
  dcs: () => http.get('/admin/logistics/distribution-centres'),
  setDcActive: (id, active) => http.patch(`/admin/logistics/distribution-centres/${enc(id)}`, { active }),
  returns: (params) => http.get('/admin/returns', params),
  returnOne: (id) => http.get(`/admin/returns/${enc(id)}`),
  returnDecision: (id, action, body = {}) => http.post(`/admin/returns/${enc(id)}/${action}`, body),
};

export const inventoryReports = {
  get: (name, params) => http.get(`/reports/inventory/${enc(name)}`, params),
  csv: (name, params) => downloadFile(`/reports/inventory/${enc(name)}`, { ...params, format: 'csv' }, `${name}.csv`),
};

/** Staff 6-digit codes and QR text typed or scanned at the Retail Point collection desk. */
export const COLLECT_QR = /^martify:collect:([A-Za-z0-9]+):(\d{4,10})$/i;

/** Loads every page of a paged list (up to 20 pages of 100), for screens that search and filter in the browser. */
export async function fetchAll(fn, params = {}) {
  const items = [];
  for (let page = 1; page <= 20; page += 1) {
    const res = await fn({ ...params, page, pageSize: 100 });
    items.push(...res.items);
    if (page >= res.pages) return { ...res, items };
  }
  return { items };
}
