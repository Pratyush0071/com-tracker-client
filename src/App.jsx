import { useEffect, useRef } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { apiClient } from './api/client.js';
import { ToastProvider, useToast } from './context/ToastContext.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { LanguageProvider } from './context/LanguageContext.jsx';
import { ProtectedRoute } from './components/common/ProtectedRoute.jsx';
import { RouteTransitionLoader } from './components/common/RouteTransitionLoader.jsx';
import { EmployeeLayout } from './components/layout/EmployeeLayout.jsx';
import { AdminLayout } from './components/layout/AdminLayout.jsx';

import { LoginPage } from './pages/auth/LoginPage.jsx';
import { EmployeeDashboard } from './pages/employee/EmployeeDashboard.jsx';
import { AddEntryPage } from './pages/employee/AddEntryPage.jsx';
import { MyEntriesPage } from './pages/employee/MyEntriesPage.jsx';
import { MyEarningsPage } from './pages/employee/MyEarningsPage.jsx';
import { EmployeeAlertsPage } from './pages/employee/EmployeeAlertsPage.jsx';

import { AdminDashboard } from './pages/admin/AdminDashboard.jsx';
import { EmployeesListPage } from './pages/admin/EmployeesListPage.jsx';
import { EmployeeDetailPage } from './pages/admin/EmployeeDetailPage.jsx';
import { SalesReportsPage } from './pages/admin/SalesReportsPage.jsx';
import { AdminEntryDetailPage } from './pages/admin/AdminEntryDetailPage.jsx';
import { AdminWithdrawalsPage } from './pages/admin/AdminWithdrawalsPage.jsx';
import { TargetManagementPage } from './pages/admin/TargetManagementPage.jsx';
import { IncentiveManagementPage } from './pages/admin/IncentiveManagementPage.jsx';
import { AdminNotificationsPage } from './pages/admin/AdminNotificationsPage.jsx';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage.jsx';
import { AdminProfilePage } from './pages/admin/AdminProfilePage.jsx';

import {
  consumePendingPushRoute,
  registerAdminPushDevice,
  setupPushListeners,
} from './services/pushNotifications.js';

function AdminPushBridge() {
  const { user, loading, setUnreadNotifications } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const seenNotificationIdsRef = useRef(new Set());
  const initializedPollRef = useRef(false);

  useEffect(() => {
    setupPushListeners({
      onForegroundNotification: ({ title, body }) => {
        const message = body ? `${title}: ${body}` : title;
        showToast(message, 'info');
        setUnreadNotifications((prev) => prev + 1);
      },
      onNavigate: (targetRoute) => {
        navigate(targetRoute);
      },
    });
  }, [navigate, showToast, setUnreadNotifications]);

  useEffect(() => {
    if (loading || !user || user.role !== 'admin') {
      seenNotificationIdsRef.current.clear();
      initializedPollRef.current = false;
      return;
    }

    registerAdminPushDevice();

    const pendingRoute = consumePendingPushRoute();
    if (pendingRoute) {
      navigate(pendingRoute, { replace: true });
    }

    let cancelled = false;
    const isNative = Capacitor.isNativePlatform();
    const syncAdminAlerts = async () => {
      const canBrowserNotify =
        !isNative && typeof Notification !== 'undefined' && Notification.permission === 'granted';
      if (cancelled) return;
      if (document.visibilityState === 'hidden' && !canBrowserNotify) return;
      try {
        const res = await apiClient.get('/admin/notifications');
        if (cancelled) return;
        const list = res.data?.notifications || [];
        setUnreadNotifications(res.data?.unreadCount || 0);

        if (!initializedPollRef.current) {
          list.forEach((n) => seenNotificationIdsRef.current.add(n._id));
          initializedPollRef.current = true;
          return;
        }

        const freshAlerts = list.filter((n) => !seenNotificationIdsRef.current.has(n._id));
        if (freshAlerts.length > 0) {
          freshAlerts.forEach((n) => seenNotificationIdsRef.current.add(n._id));
          const latest = freshAlerts[0];
          const text = latest.message ? `${latest.title}: ${latest.message}` : latest.title;
          showToast(text, 'info');
          window.dispatchEvent(new CustomEvent('ct:new-entry-push', { detail: latest }));

          if (canBrowserNotify) {
            try {
              const browserNotif = new Notification(latest.title || 'New Alert', {
                body: latest.message || '',
                tag: `ct-alert-${latest._id}`,
              });
              browserNotif.onclick = () => {
                window.focus();
                const entryId = latest.metadata?.entryId;
                if (entryId && latest.type !== 'ENTRY_DELETED') {
                  navigate(`/admin/entries/${entryId}`);
                } else {
                  navigate('/admin/notifications');
                }
                browserNotif.close();
              };
            } catch {
              // Ignore browser notification exceptions in restricted iframes
            }
          }
        }
      } catch {
        // Ignore transient polling errors
      }
    };

    syncAdminAlerts();
    const timer = setInterval(syncAdminAlerts, 12000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        syncAdminAlerts();
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [user, loading, navigate, setUnreadNotifications, showToast]);

  return null;
}

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100">
        <div className="w-8 h-8 border-2 border-teal-700 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'admin' ? '/admin/dashboard' : '/employee/dashboard'} replace />;
}

export default function App() {
  return (
    <LanguageProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <RouteTransitionLoader />
            <AdminPushBridge />
            <Routes>
              <Route path="/" element={<RootRedirect />} />
              <Route path="/login" element={<LoginPage />} />

              {/* Employee Routes */}
              <Route
                path="/employee/*"
                element={
                  <ProtectedRoute allowedRole="employee">
                    <EmployeeLayout>
                      <Routes>
                        <Route path="dashboard" element={<EmployeeDashboard />} />
                        <Route path="add-entry" element={<AddEntryPage />} />
                        <Route path="entries" element={<MyEntriesPage />} />
                        <Route path="earnings" element={<MyEarningsPage />} />
                        <Route path="alerts" element={<EmployeeAlertsPage />} />
                        <Route path="*" element={<Navigate to="/employee/dashboard" replace />} />
                      </Routes>
                    </EmployeeLayout>
                  </ProtectedRoute>
                }
              />

              {/* Admin Routes */}
              <Route
                path="/admin/*"
                element={
                  <ProtectedRoute allowedRole="admin">
                    <AdminLayout>
                      <Routes>
                        <Route path="dashboard" element={<AdminDashboard />} />
                        <Route path="employees" element={<EmployeesListPage />} />
                        <Route path="employees/:id" element={<EmployeeDetailPage />} />
                        <Route path="sales-reports" element={<SalesReportsPage />} />
                        <Route path="entries/:entryId" element={<AdminEntryDetailPage />} />
                        <Route path="withdrawals" element={<AdminWithdrawalsPage />} />
                        <Route path="targets" element={<TargetManagementPage />} />
                        <Route path="incentives" element={<IncentiveManagementPage />} />
                        <Route path="notifications" element={<AdminNotificationsPage />} />
                        <Route path="settings" element={<AdminSettingsPage />} />
                        <Route path="profile" element={<AdminProfilePage />} />
                        <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
                      </Routes>
                    </AdminLayout>
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </LanguageProvider>
  );
}
