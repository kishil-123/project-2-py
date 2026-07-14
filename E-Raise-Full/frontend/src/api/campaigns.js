import { requestJSON, requestForm } from './client';

export function getCampaigns() {
  return requestJSON('/campaigns');
}

export function getCampaign(id) {
  return requestJSON(`/campaigns/${id}`);
}

export function getMyCampaigns() {
  return requestJSON('/campaigns/mine');
}

// multipart because a campaign photo (and optional QR code image) is uploaded
export function addCampaign(formData) {
  return requestForm('/campaigns', { method: 'POST', formData });
}

export function getCampaignDonations(id) {
  return requestJSON(`/campaigns/${id}/donations`);
}

export function getReportReasons() {
  return requestJSON('/report-reasons');
}

// Anyone can flag a campaign for the super admin to review — no login required.
export function reportCampaign(campaignId, body) {
  return requestJSON(`/campaigns/${campaignId}/report`, { method: 'POST', body });
}

// Owner (org or individual) uploads a progress/financial report PDF for their own campaign.
export function uploadCampaignReportPdf(campaignId, formData) {
  return requestForm(`/campaigns/${campaignId}/report-pdf`, { method: 'POST', formData });
}
