import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { loginWithGSheet } from '../api/gsheet';
import { can, getPermissions } from '../config/roles';

const AuthContext = createContext(null);
const SESSION_KEY = 'ops_session';

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => {
    try {
      const stored = localStorage.getItem(SESSION_KEY);
      if (stored) setUser(JSON.parse(stored));
    } catch {
      localStorage.removeItem(SESSION_KEY);
    } finally {
      setLoading(false);
    }
  }, []);

  const login = useCallback(async (email, password) => {
    setError('');
    setLoading(true);
    try {
      const u = await loginWithGSheet(email, password);
      localStorage.setItem(SESSION_KEY, JSON.stringify(u));
      setUser(u);
      return u;
    } catch (err) {
      setError(err.message || 'Login failed.');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
  }, []);

  /** hasRole('admin') or hasRole('admin','executive') */
  const hasRole = useCallback(
    (...roles) => !!user && roles.map((r) => r.toLowerCase()).includes(user.role?.toLowerCase()),
    [user]
  );

  /** can('edit') — checks current user's permissions */
  const canDo = useCallback(
    (permission) => can(user?.role, permission),
    [user]
  );

  const permissions = getPermissions(user?.role);

  return (
    <AuthContext.Provider value={{ user, loading, error, login, logout, hasRole, canDo, permissions }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
