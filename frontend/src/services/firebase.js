import { initializeApp } from 'firebase/app';
import { getMessaging, getToken, onMessage, isSupported } from 'firebase/messaging';
import api from '../api/axios';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

let messagingInstance = null;


export async function registerForPushNotifications() {
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
    console.log('[fcm] Firebase not configured — skipping push registration.');
    return null;
  }
  try {
    if (!(await isSupported())) return null;

    if (!messagingInstance) {
      const app = initializeApp(firebaseConfig);
      messagingInstance = getMessaging(app);
    }

    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return null;

    const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
    const token = await getToken(messagingInstance, {
      vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
      serviceWorkerRegistration: registration,
    });

    if (token) await api.patch('/users/me/fcm-token', { fcm_token: token });


    onMessage(messagingInstance, (payload) => {
      const title = payload.notification?.title || 'SafeRide Home';
      const body = payload.notification?.body || '';
      new Notification(title, { body });
    });

    return token;
  } catch (err) {
    console.error('[fcm] push registration failed:', err.message);
    return null;
  }
}