/**
 * Module 2 API calls: cart, wishlist, checkout, orders, invoices, tickets, reviews,
 * notifications, promotions, Retail Points, vendor and admin order tools, reports.
 * Every function returns the JSON from backend/docs/api-module-2.md. Prices are
 * always calculated by the server.
 */
import { API_BASE, http, session, qs } from './http';
import { rememberProducts } from './catalogueCache';

const enc = encodeURIComponent;

/** Downloads a file from an authenticated endpoint (PDF, CSV, JSON). */
export async function downloadFile(path, params, fallbackName = 'download') {
  const res = await fetch(`${API_BASE}${path}${qs(params)}`, {
    headers: session.token ? { Authorization: `Bearer ${session.token}` } : {},
  });
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw Object.assign(new Error(data?.error?.message ?? 'The download failed. Please try again.'), { status: res.status });
  }
  const blob = await res.blob();
  const disp = res.headers.get('Content-Disposition') ?? '';
  const name = /filename="?([^";]+)"?/i.exec(disp)?.[1] ?? fallbackName;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return name;
}

/** Posts the PayFast form returned by checkout (keeps the field order). */
export function redirectToPayFast(redirect) {
  const form = document.createElement('form');
  form.method = (redirect.method ?? 'POST').toUpperCase();
  form.action = redirect.url.startsWith('/') ? `${window.location.origin}${redirect.url}` : redirect.url;
  for (const [name, value] of Object.entries(redirect.fields ?? {})) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value;
    form.appendChild(input);
  }
  document.body.appendChild(form);
  form.submit();
}

export const shopApi = {
  // public
  promotions: async (type) => {
    const res = await http.get('/promotions', { type });
    rememberProducts(res.items.flatMap((p) => p.products));
    return res;
  },
  retailPoints: (params) => http.get('/retail-points', params),
  previewCart: (items, deliveryMethod) => http.post('/cart/preview', { items, deliveryMethod }),
  productReviews: (id, params) => http.get(`/products/${enc(id)}/reviews`, params),
  track: (orderNumber, email) => http.post('/track', { orderNumber, email }),

  // cart and wishlist
  cart: (params) => http.get('/cart', params),
  addToCart: (item) => http.post('/cart/items', item),
  setCartQty: (id, quantity) => http.patch(`/cart/items/${enc(id)}`, { quantity }),
  setCartOption: (id, variantId) => http.patch(`/cart/items/${enc(id)}`, { variantId }),
  removeCartLine: (id) => http.delete(`/cart/items/${enc(id)}`),
  clearCart: () => http.delete('/cart'),
  mergeCart: (items) => http.post('/cart/merge', { items }),
  wishlist: () => http.get('/wishlist'),
  saveProduct: (id) => http.put(`/wishlist/${enc(id)}`),
  unsaveProduct: (id) => http.delete(`/wishlist/${enc(id)}`),

  // checkout
  validateCoupon: (code, deliveryMethod) => http.post('/coupons/validate', { code, deliveryMethod }),
  quote: (body) => http.post('/checkout/quote', body),
  checkout: (body) => http.post('/checkout', body),
  payAgain: (orderNumber) => http.post(`/checkout/orders/${enc(orderNumber)}/pay`),

  // customer account
  addresses: () => http.get('/account/addresses'),
  createAddress: (body) => http.post('/account/addresses', body),
  updateAddress: (id, body) => http.put(`/account/addresses/${enc(id)}`, body),
  deleteAddress: (id) => http.delete(`/account/addresses/${enc(id)}`),
  orders: (params) => http.get('/account/orders', params),
  order: (n) => http.get(`/account/orders/${enc(n)}`),
  paymentStatus: (n) => http.get(`/account/orders/${enc(n)}/payment-status`),
  cancelOrder: (n, body) => http.post(`/account/orders/${enc(n)}/cancel`, body),
  invoices: () => http.get('/account/invoices'),
  invoicePdf: (id) => downloadFile(`/account/invoices/${enc(id)}/pdf`, undefined, 'invoice.pdf'),
  tickets: () => http.get('/account/tickets'),
  ticket: (ref) => http.get(`/account/tickets/${enc(ref)}`),
  createTicket: (body) => http.post('/account/tickets', body),
  replyTicket: (ref, message) => http.post(`/account/tickets/${enc(ref)}/messages`, { message }),
  myReviews: () => http.get('/account/reviews'),
  createReview: (body) => http.post('/account/reviews', body),
  exportMyData: () => downloadFile('/account/data-export', undefined, 'my-martify-data.json'),
  deleteRequest: () => http.get('/account/delete-request'),
  requestDeletion: (body) => http.post('/account/delete-request', body),
  cancelDeletion: () => http.delete('/account/delete-request'),
  notifications: (params) => http.get('/notifications', params),
  markRead: (id) => http.post(`/notifications/${enc(id)}/read`),
  markAllRead: () => http.post('/notifications/read-all'),

  // vendor
  vendorOrders: (params) => http.get('/vendor/orders', params),
  vendorOrder: (id) => http.get(`/vendor/orders/${enc(id)}`),
  vendorSetStatus: (id, body) => http.post(`/vendor/orders/${enc(id)}/status`, body),
  vendorCancelItem: (id, itemId, body) => http.post(`/vendor/orders/${enc(id)}/items/${enc(itemId)}/cancel`, body),
  vendorInvoices: () => http.get('/vendor/invoices'),
  vendorInvoicePdf: (id) => downloadFile(`/vendor/invoices/${enc(id)}/pdf`, undefined, 'invoice.pdf'),
  vendorReport: (params) => http.get('/vendor/reports/sales', params),
  vendorReportCsv: (params) => downloadFile('/vendor/reports/sales', { ...params, format: 'csv' }, 'sales-report.csv'),
  vendorPromotions: () => http.get('/vendor/promotions'),
  vendorCreatePromotion: (body) => http.post('/vendor/promotions', body),
  vendorUpdatePromotion: (id, body) => http.put(`/vendor/promotions/${enc(id)}`, body),
  vendorEndPromotion: (id) => http.delete(`/vendor/promotions/${enc(id)}`),
  vendorReviews: () => http.get('/vendor/reviews'),

  // admin
  adminOrders: (params) => http.get('/admin/orders', params),
  adminOrder: (id) => http.get(`/admin/orders/${enc(id)}`),
  adminSetStatus: (id, subId, body) => http.post(`/admin/orders/${enc(id)}/sub-orders/${enc(subId)}/status`, body),
  adminCancelOrder: (id, body) => http.post(`/admin/orders/${enc(id)}/cancel`, body),
  adminPayments: (params) => http.get('/admin/payments', params),
  adminPayment: (id) => http.get(`/admin/payments/${enc(id)}`),
  adminRefund: (id, body) => http.post(`/admin/payments/${enc(id)}/refunds`, body),
  adminRetryRefund: (id) => http.post(`/admin/refunds/${enc(id)}/retry`),
  adminCoupons: () => http.get('/admin/coupons'),
  adminCreateCoupon: (body) => http.post('/admin/coupons', body),
  adminUpdateCoupon: (id, body) => http.put(`/admin/coupons/${enc(id)}`, body),
  adminActivateCoupon: (id) => http.post(`/admin/coupons/${enc(id)}/activate`),
  adminActivatePromotion: (id) => http.post(`/admin/promotions/${enc(id)}/activate`),
  vendorActivatePromotion: (id) => http.post(`/vendor/promotions/${enc(id)}/activate`),
  adminDeactivateCoupon: (id) => http.delete(`/admin/coupons/${enc(id)}`),
  adminPromotions: () => http.get('/admin/promotions'),
  adminCreatePromotion: (body) => http.post('/admin/promotions', body),
  adminUpdatePromotion: (id, body) => http.put(`/admin/promotions/${enc(id)}`, body),
  adminEndPromotion: (id) => http.delete(`/admin/promotions/${enc(id)}`),
  adminReviews: (params) => http.get('/admin/reviews', params),
  adminModerateReview: (id, body) => http.patch(`/admin/reviews/${enc(id)}`, body),
  adminTickets: (params) => http.get('/admin/support/tickets', params),
  adminTicket: (ref) => http.get(`/admin/support/tickets/${enc(ref)}`),
  adminReplyTicket: (ref, body) => http.post(`/admin/support/tickets/${enc(ref)}/reply`, body),
  adminCloseTicket: (ref) => http.post(`/admin/support/tickets/${enc(ref)}/close`),
  adminTemplates: () => http.get('/admin/notification-templates'),
  adminSaveTemplate: (key, body) => http.put(`/admin/notification-templates/${enc(key)}`, body),
  adminPreviewTemplate: (key, body) => http.post(`/admin/notification-templates/${enc(key)}/preview`, body),
  adminRetailPoints: () => http.get('/admin/retail-points'),
  adminCreateRetailPoint: (body) => http.post('/admin/retail-points', body),
  adminUpdateRetailPoint: (id, body) => http.put(`/admin/retail-points/${enc(id)}`, body),
  adminReport: (params) => http.get('/admin/reports/sales', params),
  adminReportCsv: (params) => downloadFile('/admin/reports/sales', { ...params, format: 'csv' }, 'sales-report.csv'),
  adminDeletionRequests: (params) => http.get('/admin/privacy/deletion-requests', params),
};

/** All distinct products across live promotions (first promotion price wins). */
export function promotionProducts(promotions) {
  const seen = new Map();
  for (const promo of promotions) for (const p of promo.products) if (!seen.has(p.id)) seen.set(p.id, { ...p, promotion: p.promotion ?? { type: promo.type, title: promo.title, endsAt: promo.endsAt } });
  return [...seen.values()];
}
