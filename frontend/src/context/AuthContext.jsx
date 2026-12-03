import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const verifySession = async () => {
      try {
        await authService.ensureCsrf();
        const profile = await authService.me();
        if (active) {
          setUser({
            userId: profile.userId,
            username: profile.username,
            email: profile.email,
            role: profile.role === 'FACULTY' ? 'TEACHER' : profile.role,
            profileId: profile.profileId,
            fullName: profile.fullName
          });
        }
      } catch {
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    verifySession();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onUnauthorized = () => {
      setUser(null);
      if (!['/login', '/register', '/register-teacher', '/forgot-password', '/reset-password'].includes(window.location.pathname)) {
        window.location.href = '/login';
      }
    };
    window.addEventListener('sms:unauthorized', onUnauthorized);
    return () => window.removeEventListener('sms:unauthorized', onUnauthorized);
  }, []);

  const login = useCallback(async (email, password, rememberMe = false, expectedRole = null) => {
    const data = await authService.login({ email, password, rememberMe, expectedRole });
    await authService.ensureCsrf();
    const userSession = {
      userId: data.userId,
      username: data.username,
      email: data.email,
      role: data.role === 'FACULTY' ? 'TEACHER' : data.role,
      profileId: data.profileId,
      fullName: data.fullName
    };
    setUser(userSession);
    return userSession;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Clear local auth state even if cookie already expired
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, logout, isAuthenticated: !!user }),
    [user, loading, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
