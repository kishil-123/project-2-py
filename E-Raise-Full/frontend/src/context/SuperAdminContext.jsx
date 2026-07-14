import { createContext, useContext, useState, useEffect } from 'react';
import { superAdmin } from '../api';

const SuperAdminContext = createContext(null);

export function SuperAdminProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    superAdmin.superAdminMe()
      .then((data) => setAdmin(data.admin))
      .catch(() => setAdmin(null))
      .finally(() => setLoading(false));
  }, []);

  const login = async ({ username, password }) => {
    try {
      const data = await superAdmin.superAdminLogin({ username, password });
      setAdmin(data.admin);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  };

  const logout = async () => {
    await superAdmin.superAdminLogout();
    setAdmin(null);
  };

  if (loading) return null;

  return (
    <SuperAdminContext.Provider value={{ admin, login, logout, isAuthenticated: !!admin }}>
      {children}
    </SuperAdminContext.Provider>
  );
}

export function useSuperAdmin() {
  const ctx = useContext(SuperAdminContext);
  if (!ctx) throw new Error('useSuperAdmin must be used within SuperAdminProvider');
  return ctx;
}
