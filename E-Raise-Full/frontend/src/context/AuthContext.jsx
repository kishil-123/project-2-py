import { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [org, setOrg] = useState(null);
  const [loading, setLoading] = useState(true);

  // On first load, check if we have an active session
  useEffect(() => {
    api.me()
      .then((data) => setOrg(data.org))
      .catch(() => setOrg(null))
      .finally(() => setLoading(false));
  }, []);

  // formData must include: orgName, contactName, email, phone, password,
  // nationalId, companyRegNumber, registrationCertificate (File)
  const signup = async (formData) => {
    try {
      const data = await api.signup(formData);
      // New accounts start in "pending verification" — we do NOT log them in.
      return { success: true, pendingApproval: true, message: data.message };
    } catch (err) {
      return { success: false, error: err.message };
    }
  };

  const login = async ({ email, password }) => {
    try {
      const data = await api.login({ email, password });
      setOrg(data.org);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message, status: err.data?.status };
    }
  };

  const logout = async () => {
    await api.logout();
    setOrg(null);
  };

  if (loading) return null; // wait for session check before rendering

  return (
    <AuthContext.Provider value={{ org, signup, login, logout, isAuthenticated: !!org }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
