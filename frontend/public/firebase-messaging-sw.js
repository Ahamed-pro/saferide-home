
importScripts('https://www.gstatic.com/firebasejs/10.13.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.13.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyCO4MeQIbdD4ioCTkEcPm_LpgGDK1bp064',
  authDomain: 'saferide-home.firebaseapp.com',
  projectId: 'saferide-home',
  storageBucket: 'saferide-home.firebasestorage.app',
  messagingSenderId: '383854106570',
  appId: '1:383854106570:web:f67466e894deec782ae133',
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const { title, body } = payload.notification || {};
  self.registration.showNotification(title || 'SafeRide Home', {
    body: body || 'You have a new notification.',
  });
});