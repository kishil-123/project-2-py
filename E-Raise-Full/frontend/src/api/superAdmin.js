import { requestJSON } from './client';

export function superAdminLogin(body) {
  return requestJSON('/superadmin/login', { method: 'POST', body });
}

export function superAdminLogout() {
  return requestJSON('/superadmin/logout', { method: 'POST' });
}

export function superAdminMe() {
  return requestJSON('/superadmin/me');
}

export function listOrgs(status = 'pending') {
  return requestJSON(`/superadmin/orgs?status=${encodeURIComponent(status)}`);
}

export function approveOrg(orgId) {
  return requestJSON(`/superadmin/orgs/${orgId}/approve`, { method: 'POST' });
}

export function rejectOrg(orgId, reason) {
  return requestJSON(`/superadmin/orgs/${orgId}/reject`, { method: 'POST', body: { reason } });
}

export function listIndividuals() {
  return requestJSON('/superadmin/individuals');
}

export function setIndividualLimit(individualId, limit) {
  return requestJSON(`/superadmin/individuals/${individualId}/limit`, { method: 'POST', body: { limit } });
}

export function listReports(status = 'pending') {
  return requestJSON(`/superadmin/reports?status=${encodeURIComponent(status)}`);
}

export function resolveReport(reportId, status) {
  return requestJSON(`/superadmin/reports/${reportId}/resolve`, { method: 'POST', body: { status } });
}
