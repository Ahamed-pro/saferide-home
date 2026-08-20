import React, { useState } from 'react';
import api from '../api/axios';


export default function SOSButton({ rideId }) {
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const trigger = async () => {
    if (!window.confirm('This will alert your emergency contact and SafeRide Home admin immediately. Continue?')) return;
    setSending(true);
    try {
      const pos = await new Promise((resolve) => {
        if (!navigator.geolocation) return resolve(null);
        navigator.geolocation.getCurrentPosition(
          (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
          () => resolve(null),
          { timeout: 4000 }
        );
      });
      await api.post(`/rides/${rideId}/sos`, {
        lat: pos?.lat, lng: pos?.lng, message: 'SOS triggered from ride tracking screen',
      });
      setSent(true);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to send SOS. Call emergency services directly if needed.');
    } finally {
      setSending(false);
    }
  };

  return (
    <button
      onClick={trigger}
      disabled={sending || sent}
      className={`fixed bottom-6 right-6 z-50 h-16 w-16 rounded-full shadow-2xl font-bold text-white flex items-center justify-center transition
        ${sent ? 'bg-slate-500' : 'bg-alert-500 hover:bg-alert-600 animate-pulse'}`}
      title="Emergency SOS"
    >
      {sent ? 'Sent' : 'SOS'}
    </button>
  );
}
