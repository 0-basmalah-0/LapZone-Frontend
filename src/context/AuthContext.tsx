import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { login as loginRequest, logout as logoutRequest, register as registerRequest, tokenFromAuthResponse } from '@/services/commerce';
import { setUnauthorizedHandler } from '@/services/http';
import type { SessionUser } from '@/types/models';
import { asRecord, text } from '@/utils/parse';
import { clearSession, readSession, userFromToken, writeSession } from '@/utils/session';

interface AuthContextValue {
  user: SessionUser | null;
  ready: boolean;
  signIn: (email: string, password: string, remember: boolean) => Promise<void>;
  signUp: (input: { fullName: string; email: string; password: string; phone?: string; address?: string }, remember: boolean) => Promise<void>;
  signOut: () => Promise<void>;
  updateLocalUser: (patch: Partial<Pick<SessionUser, 'fullName' | 'email' | 'role'>>) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function sessionFromResponse(data: unknown, remember: boolean, fallback: Partial<SessionUser>): SessionUser {
  const token = tokenFromAuthResponse(data);
  if (!token) {
    const keys = asRecord(data) ? Object.keys(asRecord(data) as object).join(', ') : typeof data;
    throw new Error(`The server did not return a bearer token. Response keys: ${keys || 'empty'}.`);
  }
  const record = asRecord(data);
  const nested = record ? asRecord(record.customer) ?? asRecord(record.user) ?? record : null;
  return userFromToken(token, {
    remember,
    fullName: text(nested?.fullName) ?? text(nested?.name) ?? fallback.fullName,
    email: text(nested?.email) ?? fallback.email,
    role: text(nested?.role) ?? fallback.role,
  });
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setUser(readSession());
    setReady(true);
  }, []);

  const signOut = useCallback(async () => {
    try {
      if (readSession()) await logoutRequest();
    } catch {
      /* Local sign-out still proceeds if the server rejects the token. */
    }
    clearSession();
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
      setUser(null);
    });
  }, []);

  const signIn = useCallback(async (email: string, password: string, remember: boolean) => {
    const data = await loginRequest(email, password);
    const session = sessionFromResponse(data, remember, { email });
    writeSession(session);
    setUser(session);
  }, []);

  const signUp = useCallback(async (
    input: { fullName: string; email: string; password: string; phone?: string; address?: string },
    remember: boolean,
  ) => {
    const data = await registerRequest({
      fullName: input.fullName,
      email: input.email,
      password: input.password,
      phone: input.phone || null,
      address: input.address || null,
    });
    const token = tokenFromAuthResponse(data);
    if (!token) {
      await signIn(input.email, input.password, remember);
      return;
    }
    const session = sessionFromResponse(data, remember, { email: input.email, fullName: input.fullName });
    writeSession(session);
    setUser(session);
  }, [signIn]);

  const updateLocalUser = useCallback((patch: Partial<Pick<SessionUser, 'fullName' | 'email' | 'role'>>) => {
    setUser((current) => {
      if (!current) return current;
      const next = { ...current, ...patch };
      writeSession(next);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ user, ready, signIn, signUp, signOut, updateLocalUser }),
    [user, ready, signIn, signUp, signOut, updateLocalUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
