import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { Bell, BellRing, CheckCheck, ChevronRight } from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { formatDateTimeIST } from '../../utils/format.js';

export function AdminNotificationsPage() {
  const { setUnreadNotifications } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [browserPerm, setBrowserPerm] = useState(() => {
    if (Capacitor.isNativePlatform() || typeof Notification === 'undefined') return 'unsupported';
    return Notification.permission;
  });

  const handleEnableBrowserAlerts = async () => {
    if (typeof Notification === 'undefined') return;
    try {
      const result = await Notification.requestPermission();
      setBrowserPerm(result);
      if (result === 'granted') {
        showToast(
          t('Browser notifications enabled!', 'ब्राउज़र नोटिफिकेशन चालू हो गया!'),
          'success'
        );
      } else if (result === 'denied') {
        showToast(
          t(
            'Notification blocked in browser settings.',
            'ब्राउज़र सेटिंग में नोटिफिकेशन ब्लॉक है।'
          ),
          'info'
        );
      }
    } catch {
      showToast(t('Could not enable browser alerts.', 'ब्राउज़र अलर्ट चालू नहीं हो सका।'), 'error');
    }
  };

  const loadNotifications = useCallback(
    async (silent = false) => {
      try {
        const res = await apiClient.get('/admin/notifications');
        setNotifications(res.data.notifications || []);
        setUnreadNotifications(res.data.unreadCount || 0);
      } catch (err) {
        if (!silent) {
          showToast(getApiErrorMessage(err, 'Failed to load notifications'), 'error');
        }
      } finally {
        setLoading(false);
      }
    },
    [setUnreadNotifications, showToast]
  );

  useEffect(() => {
    loadNotifications(false);
  }, [loadNotifications]);

  useEffect(() => {
    const onNewAlert = () => loadNotifications(true);
    window.addEventListener('ct:new-entry-push', onNewAlert);
    return () => window.removeEventListener('ct:new-entry-push', onNewAlert);
  }, [loadNotifications]);

  const handleMarkAllRead = async () => {
    try {
      await apiClient.patch('/admin/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadNotifications(0);
      showToast(t('Marked all read.', 'सभी पढ़ा हुआ चिह्नित।'), 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Action failed'), 'error');
    }
  };

  const handleClickAlert = async (n) => {
    if (!n.isRead) {
      try {
        await apiClient.patch(`/admin/notifications/${n._id}/read`);
        setNotifications((prev) =>
          prev.map((item) => (item._id === n._id ? { ...item, isRead: true } : item))
        );
        setUnreadNotifications((c) => Math.max(0, c - 1));
      } catch {
        // Ignore mark-read errors during navigation
      }
    }

    const entryId = n.metadata?.entryId;
    if (entryId && n.type !== 'ENTRY_DELETED') {
      navigate(`/admin/entries/${entryId}`);
    } else if (n.metadata?.employeeId) {
      navigate(`/admin/employees/${n.metadata.employeeId}`);
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;
  const visible = filter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-900">{t('Alerts', 'सूचनाएं')}</h1>

        <div className="flex flex-wrap items-center gap-2.5">
          {browserPerm === 'default' && (
            <button
              type="button"
              onClick={handleEnableBrowserAlerts}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 whitespace-nowrap"
            >
              <BellRing className="w-4 h-4" />
              <span>{t('Enable Browser Alerts', 'ब्राउज़र अलर्ट चालू करें')}</span>
            </button>
          )}

          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                filter === 'all' ? 'bg-slate-950 text-white shadow-xs' : 'text-slate-600'
              }`}
            >
              {t('All', 'सभी')} ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                filter === 'unread' ? 'bg-slate-950 text-white shadow-xs' : 'text-slate-600'
              }`}
            >
              {t('Unread', 'नया')} ({notifications.filter((n) => !n.isRead).length})
            </button>
          </div>

          {notifications.some((n) => !n.isRead) && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <CheckCheck className="w-4 h-4" />
              <span>{t('Mark Read', 'सभी पढ़ें')}</span>
            </button>
          )}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6">
        {visible.length === 0 ? (
          <EmptyState
            icon={Bell}
            title={t('No alerts', 'कोई सूचना नहीं')}
            description={t('No alerts right now.', 'अभी कोई नई सूचना नहीं है।')}
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {visible.map((n) => {
              const hasLink = Boolean(
                (n.metadata?.entryId && n.type !== 'ENTRY_DELETED') || n.metadata?.employeeId
              );
              return (
                <div
                  key={n._id}
                  onClick={() => handleClickAlert(n)}
                  className={`py-4 px-2 rounded-lg hover:bg-slate-50 transition-colors flex items-start justify-between gap-4 cursor-pointer ${
                    n.isRead ? 'opacity-75' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {!n.isRead && (
                        <span className="w-2 h-2 rounded-full bg-amber-600 shrink-0" />
                      )}
                      <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                    </div>
                    <p className="text-sm text-slate-600 mt-0.5">{n.message}</p>
                    <p className="text-xs text-slate-400 mt-1">{formatDateTimeIST(n.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {!n.isRead && (
                      <span className="text-xs font-semibold text-amber-700">
                        {t('New', 'नया')}
                      </span>
                    )}
                    {hasLink && <ChevronRight className="w-4 h-4 text-slate-400" />}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
