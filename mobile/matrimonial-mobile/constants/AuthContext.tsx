import React, { createContext, useContext, useState } from 'react';
import { Platform } from 'react-native';

interface AuthSession {
  token: string | null;
  userId: string | null;
  email: string | null;
  setSession: (token: string, userId: string, email: string) => void;
  clearSession: () => void;
}

const AuthContext = createContext<AuthSession>({
  token: null,
  userId: null,
  email: null,
  setSession: () => {},
  clearSession: () => {},
});

const STORAGE_TOKEN_KEY = 'matrimonial_mobile_admin_token';
const STORAGE_USER_KEY = 'matrimonial_mobile_admin_user_id';
const STORAGE_EMAIL_KEY = 'matrimonial_mobile_admin_email';

function readInitial(key: string): string | null {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      return window.sessionStorage.getItem(key);
    } catch {
      return null;
    }
  }
  return null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() =>
    readInitial(STORAGE_TOKEN_KEY)
  );
  const [userId, setUserId] = useState<string | null>(() =>
    readInitial(STORAGE_USER_KEY)
  );
  const [email, setEmail] = useState<string | null>(() =>
    readInitial(STORAGE_EMAIL_KEY)
  );

  function setSession(nextToken: string, nextUserId: string, nextEmail: string) {
    setToken(nextToken);
    setUserId(nextUserId);
    setEmail(nextEmail);
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.sessionStorage.setItem(STORAGE_TOKEN_KEY, nextToken);
      window.sessionStorage.setItem(STORAGE_USER_KEY, nextUserId);
      window.sessionStorage.setItem(STORAGE_EMAIL_KEY, nextEmail);
    }
  }

  function clearSession() {
    setToken(null);
    setUserId(null);
    setEmail(null);
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.sessionStorage.removeItem(STORAGE_TOKEN_KEY);
      window.sessionStorage.removeItem(STORAGE_USER_KEY);
      window.sessionStorage.removeItem(STORAGE_EMAIL_KEY);
    }
  }

  return (
    <AuthContext.Provider
      value={{ token, userId, email, setSession, clearSession }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAdminAuth() {
  return useContext(AuthContext);
}
