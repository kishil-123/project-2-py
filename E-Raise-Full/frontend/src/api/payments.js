import { requestJSON } from './client';

// Ask the system to mint a unique remark/verification code the donor will
// type into their mobile banking app. No free-text remark is ever collected.
export function generateVerificationCode(campaignId) {
  return requestJSON('/payments/generate-code', { method: 'POST', body: { campaignId } });
}

export function getPendingPayments() {
  return requestJSON('/pending-payments');
}

export function submitPayment(body) {
  return requestJSON('/pending-payments', { method: 'POST', body });
}

export function verifyPayment(id, body) {
  return requestJSON(`/pending-payments/${id}/verify`, { method: 'POST', body });
}

export function getAllDonations() {
  return requestJSON('/donations');
}
