import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { http, session } from '../services/http';

/**
 * Real session against the Martify API. The token lives in localStorage and is sent
 * as a Bearer header; the server can revoke it at any time (sign-out, suspension).
 * Staff sign-in is two steps: password, then a 6-digit code sent by email.
 */
const AuthContext = createContext(null);

/** Adds the display fields the existing account screens use. */
function toUser(u) {
  if (!u) return null;
  return {
    ...u,
    name: `${u.firstName} ${u.lastName}`.trim(),
    memberSince: u.createdAt,
    addresses: u.addresses ?? [],
    walletBalance: u.walletBalance ?? 0,
  };
}

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(null);
  const [ready, setReady] = useState(!session.token);

  const refresh = useCallback(async () => {
    if (!session.token) {
      setUserState(null);
      return null;
    }
    try {
      const { user: u } = await http.get('/auth/me');
      const mapped = toUser(u);
      setUserState(mapped);
      return mapped;
    } catch {
      setUserState(null);
      return null;
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    refresh();
    // Another tab signed in or out, or the API rejected the token.
    const onSession = (e) => { if (!e.detail?.signedIn) setUserState(null); };
    const onStorage = (e) => { if (e.key === 'mf.token') refresh(); };
    window.addEventListener('mf:session', onSession);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('mf:session', onSession);
      window.removeEventListener('storage', onStorage);
    };
  }, [refresh]);

  const acceptSession = useCallback((res) => {
    session.set(res.token);
    const mapped = toUser(res.user);
    setUserState(mapped);
    return mapped;
  }, []);

  /** Returns the user, or { twoFactorRequired, challengeToken, sentTo } for staff. */
  const login = useCallback(async ({ email, password }) => {
    const res = await http.post('/auth/login', { email, password });
    if (res.twoFactorRequired) return res;
    return acceptSession(res);
  }, [acceptSession]);

  const verifyTwoFactor = useCallback(async (challengeToken, code) => acceptSession(await http.post('/auth/login/2fa', { challengeToken, code })), [acceptSession]);

  const register = useCallback(async (data) => acceptSession(await http.post('/auth/register', data)), [acceptSession]);

  const logout = useCallback(async () => {
    try {
      if (session.token) await http.post('/auth/logout');
    } catch {
      /* already signed out on the server */
    }
    session.set(null);
    setUserState(null);
  }, []);

  const setUser = useCallback((u) => setUserState(toUser(u)), []);

  const value = useMemo(
    () => ({ user, ready, isSignedIn: Boolean(user), login, verifyTwoFactor, register, logout, refresh, setUser, acceptSession }),
    [user, ready, login, verifyTwoFactor, register, logout, refresh, setUser, acceptSession],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

AuthProvider.propTypes = { children: PropTypes.node };

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
