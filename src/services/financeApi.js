/**
 * Module 4A API calls: wallets, commissions, payouts, refunds, disputes and reconciliation.
 * Every function returns the JSON described in backend/docs/api-module-4a.md.
 */
import { http } from './http';
import { downloadFile } from './shopApi';

const enc = encodeURIComponent;

export const wallet = {
  summary: () => http.get('/wallet'),
  statement: (params) => http.get('/wallet/statement', params),
  refunds: () => http.get('/wallet/refunds'),
  topUps: () => http.get('/wallet/top-ups'),
  startTopUp: (amount) => http.post('/wallet/top-ups', { amount }),
  dispute: (body) => http.post('/account/disputes', body),
};

export const vendorFin = {
  wallet: () => http.get('/vendor/finance/wallet'),
  statement: (params) => http.get('/vendor/finance/statement', params),
  commissions: (params) => http.get('/vendor/finance/commissions', params),
  settlements: () => http.get('/vendor/finance/settlements'),
  settlement: (id) => http.get(`/vendor/finance/settlements/${enc(id)}`),
  refunds: () => http.get('/vendor/finance/refunds'),
};

export const earnings = {
  summary: () => http.get('/earnings'),
  statement: (params) => http.get('/earnings/statement', params),
};

export const adminFin = {
  overview: () => http.get('/admin/finance/overview'),
  wallets: (params) => http.get('/admin/finance/wallets', params),
  walletStatement: (id, params) => http.get(`/admin/finance/wallets/${enc(id)}/statement`, params),
  ledger: (params) => http.get('/admin/finance/ledger', params),
  reconciliations: () => http.get('/admin/finance/reconciliation'),
  runReconciliation: () => http.post('/admin/finance/reconciliation/run'),
  rules: (params) => http.get('/admin/finance/commission-rules', params),
  addRule: (body) => http.post('/admin/finance/commission-rules', body),
  commissions: (params) => http.get('/admin/finance/commissions', params),
  fees: () => http.get('/admin/finance/retail-point-fees'),
  setFees: (body) => http.put('/admin/finance/retail-point-fees', body),
  runs: () => http.get('/admin/finance/payout-runs'),
  run: (id) => http.get(`/admin/finance/payout-runs/${enc(id)}`),
  createRun: () => http.post('/admin/finance/payout-runs'),
  approveRun: (id) => http.post(`/admin/finance/payout-runs/${enc(id)}/approve`),
  cancelRun: (id) => http.post(`/admin/finance/payout-runs/${enc(id)}/cancel`),
  markPaid: (id, reference) => http.post(`/admin/finance/settlements/${enc(id)}/paid`, { reference }),
  refunds: (params) => http.get('/admin/finance/refunds', params),
  createRefund: (body) => http.post('/admin/finance/refunds', body),
  retryRefund: (id) => http.post(`/admin/finance/refunds/${enc(id)}/retry`),
  disputes: () => http.get('/admin/finance/disputes'),
  decide: (id, body) => http.post(`/admin/finance/disputes/${enc(id)}/decide`, body),
  categories: () => http.get('/admin/categories'),
  vendors: (params) => http.get('/admin/vendors', params),
};

/** Module 4B reports. `scope` is "admin" or "vendor"; downloads keep the signed-in person's access rules. */
export const reportsApi = {
  list: (scope) => http.get(scope === 'vendor' ? '/vendor/reports/view' : '/admin/reports/view'),
  run: (scope, key, params) => http.get(`${scope === 'vendor' ? '/vendor/reports/view' : '/admin/reports/view'}/${enc(key)}`, params),
  download: (scope, key, format, params) => downloadFile(`${scope === 'vendor' ? '/vendor/reports/view' : '/admin/reports/view'}/${enc(key)}`, { ...params, format }, `${key}.${format}`),
  figures: (params) => http.get('/admin/finance/summary', params),
  statement: (path, format, params) => downloadFile(path, { ...params, format }, `statement.${format}`),
};

/** Data retention (Module 4B). */
export const retentionApi = {
  overview: () => http.get('/admin/privacy/retention'),
  preview: () => http.post('/admin/privacy/unused-accounts/preview'),
};

/** API integrations page (Module 4B). */
export const integrationsApi = {
  status: () => http.get('/admin/integrations/status'),
  events: (params) => http.get('/admin/integrations/events', params),
  retry: (id) => http.post(`/admin/integrations/logs/${enc(id)}/retry`),
  clients: () => http.get('/admin/integrations/clients'),
  createClient: (body) => http.post('/admin/integrations/clients', body),
  revokeClient: (id) => http.delete(`/admin/integrations/clients/${enc(id)}`),
};
