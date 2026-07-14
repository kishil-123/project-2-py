import { createContext, useContext, useState, useEffect } from 'react';
import { individual } from '../api';

const IndividualAuthContext = createContext(null);

export function IndividualAuthProvider({ children }) {
  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    individual.me()
      .then((data) => setAccount(data.individual))
      .catch(() => setAccount(null))
      .finally(() => setLoading(false));
  }, []);

  const signup = async ({ fullName, email, password }) => {
    try {
      const data = await individual.signup({ fullName, email, password });
      setAccount(data.individual);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  };

  const login = async ({ email, password }) => {
    try {
      const data = await individual.login({ email, password });
      setAccount(data.individual);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  };

  const logout = async () => {
    await individual.logout();
    setAccount(null);
  };

  if (loading) return null;

  return (
    <IndividualAuthContext.Provider value={{ account, signup, login, logout, isAuthenticated: !!account }}>
      {children}
    </IndividualAuthContext.Provider>
  );
}

export function useIndividualAuth() {
  const ctx = useContext(IndividualAuthContext);
  if (!ctx) throw new Error('useIndividualAuth must be used within IndividualAuthProvider');
  return ctx;
}
