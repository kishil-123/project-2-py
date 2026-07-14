import * as auth from './auth';
import * as campaigns from './campaigns';
import * as payments from './payments';
import * as superAdmin from './superAdmin';
import * as individual from './individual';

export { resolveUploadUrl } from './client';

// Kept as a single `api` object so existing call sites (api.getCampaigns(), etc.)
// continue to work without touching every page.
export const api = {
  ...auth,
  ...campaigns,
  ...payments,
};

export { auth, campaigns, payments, superAdmin, individual };
