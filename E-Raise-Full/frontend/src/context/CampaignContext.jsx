import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../api';

const CampaignContext = createContext(null);

export function CampaignProvider({ children }) {
  const [campaigns, setCampaigns] = useState([]);
  const [donations, setDonations] = useState([]);
  const [pendingPayments, setPendingPayments] = useState([]);
  const [loadingCampaigns, setLoadingCampaigns] = useState(true);

  const [theme, setThemeState] = useState(() => localStorage.getItem('eRaiseTheme') || 'orange-black');

  const themes = {
    'orange-black': { '--sage':'#FF8D28','--sage-light':'#FFA352','--sage-pale':'#FFF5EC','--earth':'#000000','--earth-pale':'#EAEAEA','--ink':'#1A1A1A','--ink-mid':'#555555','--ink-light':'#999999','--cream':'#FAF9F6','--border':'#E5E5E5' },
    'classic-sage': { '--sage':'#C2415A','--sage-light':'#DD6B7F','--sage-pale':'#FBEAEE','--earth':'#E0972C','--earth-pale':'#FCF1DD','--ink':'#2B1E1C','--ink-mid':'#6B5957','--ink-light':'#A6938F','--cream':'#FDF8F4','--border':'#EEE0DB' },
    'forest-fresh': { '--sage':'#2E7D32','--sage-light':'#4CAF50','--sage-pale':'#E8F5E9','--earth':'#1565C0','--earth-pale':'#E3F2FD','--ink':'#1C2E1F','--ink-mid':'#4E6A52','--ink-light':'#7F9E83','--cream':'#FAFDFB','--border':'#E2EBE4' },
  };

  const setTheme = (t) => {
    setThemeState(t);
    localStorage.setItem('eRaiseTheme', t);
  };

  useEffect(() => {
    const vars = themes[theme] || themes['orange-black'];
    Object.entries(vars).forEach(([k, v]) => document.documentElement.style.setProperty(k, v));
  }, [theme]);

  // Load all public campaigns (only campaigns owned by approved organizations)
  const fetchCampaigns = useCallback(() => {
    setLoadingCampaigns(true);
    api.getCampaigns()
      .then(setCampaigns)
      .catch(console.error)
      .finally(() => setLoadingCampaigns(false));
  }, []);

  useEffect(() => { fetchCampaigns(); }, [fetchCampaigns]);

  // newCampaignFormData is a FormData instance (multipart: includes the image file)
  const addCampaign = async (newCampaignFormData) => {
    const created = await api.addCampaign(newCampaignFormData);
    setCampaigns((prev) => [created, ...prev]);
    return created;
  };

  // Fetch verified donations for a specific campaign
  const fetchCampaignDonations = async (campaignId) => {
    const data = await api.getCampaignDonations(campaignId);
    setDonations(data);
    return data;
  };

  // Fetch pending payments (org admin only)
  const fetchPendingPayments = async () => {
    const data = await api.getPendingPayments();
    setPendingPayments(data);
    return data;
  };

  // Step 1: ask the backend for a unique verification code (the "generated remark")
  const generateVerificationCode = async (campaignId) => {
    const data = await api.generateVerificationCode(campaignId);
    return data.verificationCode;
  };

  // Step 2: donor confirms they paid, using ONLY the system-generated code — no free-text remark
  const submitPendingPayment = async (campaignId, amount, donorName, verificationCode) => {
    return api.submitPayment({ campaignId, amount, donorName, verificationCode });
  };

  // Org admin verifies/rejects a payment by cross-checking their real bank statement
  const verifyPayment = async (paymentId, isVerified) => {
    await api.verifyPayment(paymentId, { verified: isVerified });
    await fetchPendingPayments();
    fetchCampaigns();
  };

  const getTotalForCampaign = (campaignId) =>
    donations.filter((d) => d.campaignId === Number(campaignId)).reduce((s, d) => s + d.amount, 0);

  return (
    <CampaignContext.Provider value={{
      campaigns, donations, pendingPayments, loadingCampaigns,
      theme, setTheme,
      addCampaign,
      fetchCampaigns, fetchCampaignDonations, fetchPendingPayments,
      generateVerificationCode, submitPendingPayment, verifyPayment,
      getTotalForCampaign,
    }}>
      {children}
    </CampaignContext.Provider>
  );
}

export function useCampaigns() {
  const ctx = useContext(CampaignContext);
  if (!ctx) throw new Error('useCampaigns must be used within a CampaignProvider');
  return ctx;
}
