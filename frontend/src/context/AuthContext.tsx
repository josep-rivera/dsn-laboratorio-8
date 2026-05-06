import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { decodeJwt, type JwtPayload } from '../utils/jwt';

const STORAGE_KEY = 'auth_token';

interface AuthContextValue {
  token: string | null;
  claims: JwtPayload | null;
  login: (token: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(STORAGE_KEY));
  const [claims, setClaims] = useState<JwtPayload | null>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? decodeJwt(stored) : null;
  });

  const login = useCallback((newToken: string) => {
    localStorage.setItem(STORAGE_KEY, newToken);
    setToken(newToken);
    setClaims(decodeJwt(newToken));
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setToken(null);
    setClaims(null);
  }, []);

  return (
    <AuthContext.Provider value={{ token, claims, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
