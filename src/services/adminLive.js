/**
 * Admin API (Module 1, live). Every call is checked on the server against the
 * signed-in staff member's permissions, and every change is written to the audit log.
 * Screens for later modules (orders, wallets, logistics...) still use adminApi.js sample data.
 */
import { API_BASE, http, session } from './http';
import { reloadCategories } from './bootstrap';

const VENDOR_STATUS = { PENDING: 'Pending review', APPROVED: 'Approved', REJECTED: 'Declined', SUSPENDED: 'Suspended' };
const DOC_STATUS = { PENDING: 'Uploaded', APPROVED: 'Approved', REJECTED: 'Rejected' };

// ------------------------------------------------------------------ dashboard

export const getDashboard = () => http.get('/admin/dashboard');

// ------------------------------------------------------------------ vendors

function vendorRow(v) {
  return {
    id: v.uuid,
    slug: v.id,
    name: v.storeName,
    legalName: v.legalName,
    registrationNo: v.registrationNo || null,
    city: v.dispatchAddress.city,
    province: v.dispatchAddress.province,
    address: [v.dispatchAddress.line1, v.dispatchAddress.line2, v.dispatchAddress.suburb, v.dispatchAddress.city, v.dispatchAddress.postalCode].filter(Boolean).join(', '),
    category: v.category,
    applicationId: v.applicationId,
    status: VENDOR_STATUS[v.statusCode],
    statusCode: v.statusCode,
    statusNote: v.statusReason,
    vatRegistered: v.vatRegistered,
    vatNo: v.vatNo,
    bankVerified: Boolean(v.bank?.verified),
    bank: v.bank,
    owner: v.ownerName,
    contact: { name: v.contactName, email: v.email, phone: v.phone },
    appliedAt: v.submittedAt,
    products: v.productCount,
    featured: v.featured,
    documents: v.documents.map((d) => ({ id: d.id, kind: d.kind, type: d.type, file: d.file, status: DOC_STATUS[d.statusCode], uploadedAt: d.uploadedAt })),
  };
}

export async function getVendors() {
  const res = await http.get('/admin/vendors', { pageSize: 100 });
  return res.items.map(vendorRow);
}

/** status: Approved | Declined | Suspended */
export function setVendorStatus(id, status, reason) {
  const action = { Approved: 'approve', Declined: 'reject', Suspended: 'suspend' }[status];
  return http.post(`/admin/vendors/${id}/${action}`, { reason });
}

export const setVendorFeatured = (id, featured) => http.patch(`/admin/vendors/${id}/featured`, { featured });
export const setBankVerified = (id, verified) => http.patch(`/admin/vendors/${id}/bank-verification`, { verified });
export const setDocumentStatus = (vendorId, docId, status, note) => http.patch(`/admin/vendors/${vendorId}/documents/${docId}`, { status: { Approved: 'APPROVED', Rejected: 'REJECTED', Uploaded: 'PENDING' }[status] ?? status, note });

/** Opens a private vendor document in a new tab (fetched with the session token; the download is audited). */
export async function openVendorDocument(vendorId, docId) {
  const res = await fetch(`${API_BASE}/admin/vendors/${vendorId}/documents/${docId}/file`, { headers: { Authorization: `Bearer ${session.token}` } });
  if (!res.ok) throw new Error(res.status === 404 ? 'The file is missing from storage (sample documents have no file).' : 'You cannot open this document.');
  const url = URL.createObjectURL(await res.blob());
  window.open(url, '_blank', 'noopener');
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

// ------------------------------------------------------------------ categories & brands

export async function getCategoryTree() {
  return (await http.get('/admin/categories')).items;
}

export async function saveCategory(c) {
  const body = { name: c.name, tagline: c.tagline || null, icon: c.icon || null, image: c.image || null, active: c.active, sortOrder: Number(c.sortOrder) || 0, parentId: c.parentId || null };
  const res = c.id ? await http.patch(`/admin/categories/${c.id}`, body) : await http.post('/admin/categories', body);
  await reloadCategories().catch(() => undefined);
  return res;
}

export async function deleteCategory(id) {
  await http.delete(`/admin/categories/${id}`);
  await reloadCategories().catch(() => undefined);
}

export async function getBrands() {
  return (await http.get('/admin/brands')).items;
}
export const createBrand = (name) => http.post('/admin/brands', { name });
export const setBrandStatus = (id, status) => http.patch(`/admin/brands/${id}`, { status });
export const deleteBrand = (id) => http.delete(`/admin/brands/${id}`);

// ------------------------------------------------------------------ products

export async function getProducts(params = {}) {
  return http.get('/admin/products', { pageSize: 100, ...params });
}

/** action: approve | reject | archive | restore | feature | unfeature */
export const moderateProduct = (id, action, reason) => http.patch(`/admin/products/${id}`, { action, reason });

// ------------------------------------------------------------------ customers, staff, audit

export const getCustomers = (params = {}) => http.get('/admin/customers', { pageSize: 100, ...params });
export const setCustomerStatus = (id, status, reason) => http.patch(`/admin/customers/${id}/status`, { status, reason });

export const getStaff = () => http.get('/admin/staff', { pageSize: 100 });
export const getRoles = () => http.get('/admin/roles');
export const getLocations = () => http.get('/admin/locations');
export const inviteStaff = (data) => http.post('/admin/staff', data);
export const updateStaff = (id, changes) => http.patch(`/admin/staff/${id}`, changes);
export const setRolePermissions = (key, permissions) => http.put(`/admin/roles/${key}/permissions`, { permissions });

export const getAuditLogs = (params = {}) => http.get('/admin/audit-logs', { pageSize: 100, ...params });

// ------------------------------------------------------------------ settings & locations

export async function getSettings() {
  return (await http.get('/admin/settings')).items;
}
export const saveSettings = (values) => http.put('/admin/settings', { values });

export async function getWarehouses() {
  return (await http.get('/admin/warehouses')).items;
}
