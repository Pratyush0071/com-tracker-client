import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { apiClient, getStoredToken } from '../api/client.js';

const FCM_TOKEN_STORAGE_KEY = 'ct_fcm_device_token';
const ADMIN_CHANNEL_ID = 'admin_entries';

let listenersInitialized = false;
let currentFcmToken = null;
let pendingNavigationRoute = null;
let currentRole = null;

let foregroundCallback = null;
let navigateCallback = null;

function readStoredFcmToken() {
  if (currentFcmToken) return currentFcmToken;
  try {
    return localStorage.getItem(FCM_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function saveStoredFcmToken(token) {
  currentFcmToken = token;
  try {
    if (token) {
      localStorage.setItem(FCM_TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(FCM_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted WebViews
  }
}

function resolveNotificationRoute(data) {
  if (!data || typeof data !== 'object') return null;
  if (data.entryId) {
    return `/admin/entries/${encodeURIComponent(String(data.entryId))}`;
  }
  if (typeof data.route === 'string' && data.route.startsWith('/admin/')) {
    return data.route;
  }
  return '/admin/sales-reports';
}

async function sendTokenToBackend(token) {
  if (!token || currentRole !== 'admin' || !getStoredToken()) {
    return;
  }
  try {
    const platform = Capacitor.getPlatform();
    const deviceName =
      typeof navigator !== 'undefined' && navigator.userAgent
        ? navigator.userAgent.slice(0, 100)
        : platform;
    await apiClient.post('/admin/devices/register', {
      token,
      platform: platform === 'ios' ? 'ios' : 'android',
      deviceName,
    });
  } catch (err) {
    console.error('[Push] Failed to register FCM token with backend:', err?.message || err);
  }
}

async function ensureAndroidNotificationChannel() {
  if (Capacitor.getPlatform() !== 'android') return;
  try {
    await PushNotifications.createChannel({
      id: ADMIN_CHANNEL_ID,
      name: 'New Entry Alerts',
      description: 'Real-time notifications when employees submit new sales entries.',
      importance: 5,
      visibility: 1,
      sound: 'default',
      vibration: true,
      lights: true,
    });
  } catch (err) {
    console.warn('[Push] Unable to create Android notification channel:', err?.message || err);
  }
}

export async function setupPushListeners({ onForegroundNotification, onNavigate } = {}) {
  foregroundCallback = onForegroundNotification || null;
  navigateCallback = onNavigate || null;

  if (!Capacitor.isNativePlatform()) {
    return;
  }

  if (listenersInitialized) {
    return;
  }
  listenersInitialized = true;

  await ensureAndroidNotificationChannel();

  await PushNotifications.addListener('registration', async (tokenObj) => {
    const token = tokenObj?.value;
    if (!token) return;
    saveStoredFcmToken(token);
    if (currentRole === 'admin') {
      await sendTokenToBackend(token);
    }
  });

  await PushNotifications.addListener('registrationError', (error) => {
    console.error('[Push] FCM registration error:', JSON.stringify(error));
  });

  // Foreground notification received while app is open
  await PushNotifications.addListener('pushNotificationReceived', (notification) => {
    const title = notification?.title || 'New Entry Added';
    const body = notification?.body || '';
    const data = notification?.data || {};

    if (typeof foregroundCallback === 'function') {
      foregroundCallback({ title, body, data });
    }
    window.dispatchEvent(new CustomEvent('ct:new-entry-push', { detail: { title, body, data } }));
  });

  // Notification tapped (background OR app launched from killed/closed state)
  await PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
    const data = action?.notification?.data || {};
    const targetRoute = resolveNotificationRoute(data);
    if (!targetRoute) return;

    if (currentRole === 'admin' && typeof navigateCallback === 'function') {
      navigateCallback(targetRoute);
    } else {
      pendingNavigationRoute = targetRoute;
    }
  });
}

export async function registerAdminPushDevice() {
  currentRole = 'admin';

  if (!Capacitor.isNativePlatform()) {
    return;
  }

  try {
    await ensureAndroidNotificationChannel();

    let permStatus = await PushNotifications.checkPermissions();
    if (permStatus.receive === 'prompt' || permStatus.receive === 'prompt-with-rationale') {
      permStatus = await PushNotifications.requestPermissions();
    }

    if (permStatus.receive !== 'granted') {
      console.warn('[Push] Notification permission not granted on device.');
      return;
    }

    // Request latest FCM registration token from native Android/Firebase
    await PushNotifications.register();

    // If token was already cached during this session (e.g. after re-login), sync immediately
    const existingToken = readStoredFcmToken();
    if (existingToken) {
      await sendTokenToBackend(existingToken);
    }
  } catch (err) {
    console.error('[Push] Failed to initialize Admin push notifications:', err?.message || err);
  }
}

export async function unregisterDevicePushToken() {
  currentRole = null;
  const token = readStoredFcmToken();

  if (token && getStoredToken()) {
    try {
      await apiClient.post('/auth/devices/unregister', { token });
    } catch (err) {
      console.warn('[Push] Failed to unregister device token:', err?.message || err);
    }
  }

  if (Capacitor.isNativePlatform()) {
    try {
      await PushNotifications.removeAllDeliveredNotifications();
    } catch {
      // Ignore cleanup errors
    }
  }
}

export function setCurrentPushRole(role) {
  currentRole = role || null;
}

export function consumePendingPushRoute() {
  const route = pendingNavigationRoute;
  pendingNavigationRoute = null;
  return route;
}
