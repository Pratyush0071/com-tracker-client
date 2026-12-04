import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  apiClient,
  clearAuthSession,
  getStoredToken,
  getStoredUserJson,
  storeAuthSession,
} from '../api/client.js';
import {
  setCurrentPushRole,
  unregisterDevicePushToken,
} from '../services/pushNotifications.js';
import { useToast } from './ToastContext.jsx';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { showToast } = useToast();
  const [user, setUser] = useState(() => {
    const raw = getStoredUserJson();
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  });
  const [companyName, setCompanyName] = useState('Commission Tracker');
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [loading, setLoading] = useState(Boolean(getStoredToken()));

  const refreshMe = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setCurrentPushRole(null);
      setLoading(false);
      return;
    }
    try {
      const res = await apiClient.get('/auth/me');
      setUser(res.data.user);
      setCurrentPushRole(res.data.user?.role || null);
      setCompanyName(res.data.companyName || 'Commission Tracker');
      setUnreadNotifications(res.data.unreadNotifications || 0);
    } catch {
      clearAuthSession();
      setUser(null);
      setCurrentPushRole(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  useEffect(() => {
    const handleExpired = () => {
      setUser(null);
      setCurrentPushRole(null);
      showToast('Your session has expired. Please sign in again.', 'error');
    };
    window.addEventListener('lakshya:session-expired', handleExpired);
    return () => window.removeEventListener('lakshya:session-expired', handleExpired);
  }, [showToast]);

  const login = useCallback(async (identifier, password, remember) => {
    const res = await apiClient.post('/auth/login', { identifier, password });
    const { token, user: loggedUser } = res.data;
    storeAuthSession(token, JSON.stringify(loggedUser), remember);

    // If a non-admin logs into a device previously used by an Admin,
    // immediately disassociate the device's FCM token so Admin pushes stop.
    if (loggedUser?.role !== 'admin') {
      await unregisterDevicePushToken();
    }

    setCurrentPushRole(loggedUser?.role || null);
    setUser(loggedUser);
    return loggedUser;
  }, []);

  const logout = useCallback(async () => {
    // Disassociate device FCM token BEFORE clearing auth credentials
    await unregisterDevicePushToken();
    clearAuthSession();
    setUser(null);
    setUnreadNotifications(0);
    showToast('Signed out successfully.', 'info');
  }, [showToast]);

  return (
    <AuthContext.Provider
      value={{
        user,
        companyName,
        unreadNotifications,
        loading,
        login,
        logout,
        refreshMe,
        setUnreadNotifications,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
