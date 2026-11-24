import { createContext, useState, useEffect, useContext, useCallback } from 'react';
import { authApi } from '../api/authApi';
import { ROLE_DASHBOARD_ROUTES } from '../utils/constants';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mfaChallenge, setMfaChallenge] = useState(null);

  const checkAuthStatus = useCallback(async () => {
    try {
      const { data } = await authApi.getMe();
      if (data.success && data.data) {
        setUser(data.data);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    authApi.getMe()
      .then(({ data }) => {
        if (!isMounted) return;
        if (data.success && data.data) {
          setUser(data.data);
        } else {
          setUser(null);
        }
      })
      .catch(() => {
        if (isMounted) setUser(null);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    const handleSessionExpired = () => {
      setUser(null);
      setMfaChallenge(null);
      // Redirect to login with session-expired notice
      if (!window.location.pathname.startsWith('/login') &&
          !window.location.pathname.startsWith('/forgot-password') &&
          !window.location.pathname.startsWith('/reset-password') &&
          !window.location.pathname.startsWith('/activate')) {
        window.location.href = '/login?reason=session_expired';
      }
    };
    window.addEventListener('auth:session-expired', handleSessionExpired);
    return () => {
      isMounted = false;
      window.removeEventListener('auth:session-expired', handleSessionExpired);
    };
  }, []);

  const checkChallengeStatus = useCallback(async () => {
    try {
      const { data } = await authApi.getChallengeStatus();
      if (data.success && data.hasChallenge) {
        const challengeData = {
          username: data.user?.username,
          role: data.user?.role,
          fullName: data.user?.fullName,
          pendingMfaSetup: data.pendingMfaSetup
        };
        setMfaChallenge(challengeData);
        return { hasChallenge: true, ...challengeData };
      }
    } catch {
      // ignore
    }
    return { hasChallenge: false };
  }, []);

  const login = async (username, password, portalType = null, designation = null) => {
    const { data } = await authApi.login(username, password, portalType, designation);
    if (data.require2FA) {
      setMfaChallenge({
        username: data.user?.username || username,
        role: data.user?.role,
        fullName: data.user?.fullName,
        pendingMfaSetup: data.pendingMfaSetup
      });
    } else if (data.user) {
      setUser(data.user);
      setMfaChallenge(null);
    }
    return data;
  };

  const verifyMfa = async (code, isRecoveryCode = false) => {
    const { data } = await authApi.verifyMfa(code, isRecoveryCode);
    if (data.success && data.user) {
      setUser(data.user);
      setMfaChallenge(null);
    }
    return data;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      setMfaChallenge(null);
    }
  };

  const getDashboardRoute = () => {
    if (!user) return '/login';
    return ROLE_DASHBOARD_ROUTES[user.role] || '/dashboard';
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      mfaChallenge,
      setMfaChallenge,
      login,
      verifyMfa,
      logout,
      checkAuthStatus,
      checkChallengeStatus,
      getDashboardRoute
    }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);