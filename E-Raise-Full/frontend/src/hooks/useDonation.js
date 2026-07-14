import { useCampaigns } from '../context/CampaignContext';

// Convenience hook for donation-related state/actions.
export function useDonation() {
  const {
    donations,
    generateVerificationCode,
    submitPendingPayment,
    getTotalForCampaign,
  } = useCampaigns();
  return { donations, generateVerificationCode, submitPendingPayment, getTotalForCampaign };
}
