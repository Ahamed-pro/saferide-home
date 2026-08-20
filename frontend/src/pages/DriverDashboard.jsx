import React, { useEffect, useRef, useState } from 'react';
import api from '../api/axios';
import { getSocket } from '../services/socket';
import { registerForPushNotifications } from '../services/firebase';

const tabs = [
  { key: 'available', label: 'Available bookings' },
  { key: 'mine', label: 'My assigned rides' },
];

export default function DriverDashboard() {
  const [tab, setTab] = useState('available');
  const [available, setAvailable] = useState([]);
  const [mine, setMine] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newRideBanner, setNewRideBanner] = useState(null);

  const load = async () => {
    try {
      setLoading(true);

      const [a, m] = await Promise.all([
        api.get('/rides/available'),
        api.get('/rides/driver/mine'),
      ]);

      setAvailable(a.data.rides);
      setMine(m.data.rides);
    } catch (err) {
      console.error('Failed to load rides:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    registerForPushNotifications();
  }, []);

  useEffect(() => {
    const socket = getSocket();

    if (!socket) return;

    const onNewRide = (ride) => {
      setNewRideBanner(ride);
      load();

      if (
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted'
      ) {
        new Notification('🚕 New Ride Available', {
          body: `${ride.pickup_address} → ${ride.drop_address} (${ride.distance_km} km)`,
        });
      }
    };

    socket.on('new_ride', onNewRide);

    return () => {
      socket.off('new_ride', onNewRide);
    };

  }, []);

  // Accept ride
  const accept = async (id) => {
    try {
      await api.patch(`/rides/${id}/accept`);
      await load();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not accept ride.');
    }
  };
  const setStatus = async (id, status) => {
    try {
      await api.patch(`/rides/${id}/status`, { status });
      await load();
    } catch (err) {
      console.error('Status update failed:', err);

      alert(
        err.response?.data?.message ||
          `Could not update ride status to ${status}.`
      );
    }
  };

  // Open the driver's native phone dialer
  const callCustomer = (phone) => {
    if (!phone) {
      alert('Customer phone number is not available.');
      return;
    }

    // Remove spaces, brackets and dashes.
    // Keep + for international numbers.
    const cleanPhone = String(phone).replace(/[^\d+]/g, '');

    if (!cleanPhone) {
      alert('Customer phone number is invalid.');
      return;
    }

    window.location.href = `tel:${cleanPhone}`;
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">

      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <h1 className="font-display text-2xl font-bold">
          Driver dashboard
        </h1>

        <LiveLocationToggle />
      </div>

      {/* New ride notification */}
      {newRideBanner && (
        <div className="ticket-dark p-4 mb-6 border border-safe-400/40 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-safe-400">
              🚕 New ride available
            </div>

            <div className="text-sm text-slate-300">
              {newRideBanner.pickup_address}
              {' → '}
              {newRideBanner.drop_address}
              {' · '}
              {newRideBanner.distance_km} km
            </div>
          </div>

          <button
            onClick={() => setNewRideBanner(null)}
            className="text-slate-500 hover:text-slate-300 text-sm shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium ${
              tab === t.key
                ? 'bg-safe-400 text-night-950'
                : 'bg-white/5 text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Content */}
      {loading ? (
        <p className="text-slate-400">Loading…</p>
      ) : tab === 'available' ? (
        available.length === 0 ? (
          <div className="card p-10 text-center text-slate-400">
            No pre-booked rides available right now.
          </div>
        ) : (
          <div className="space-y-4">
            {available.map((r) => (
              <AvailableRideCard
                key={r.id}
                ride={r}
                onAccept={() => accept(r.id)}
              />
            ))}
          </div>
        )
      ) : mine.length === 0 ? (
        <div className="card p-10 text-center text-slate-400">
          You haven't accepted any rides yet.
        </div>
      ) : (
        <div className="space-y-4">
          {mine.map((r) => (
            <div key={r.id} className="ticket-dark p-5">

              <div className="flex items-start justify-between gap-4">

                {/* Customer information */}
                <div className="flex items-start gap-3">

                  <img
                    src={r.customer_photo}
                    alt=""
                    className="h-12 w-12 rounded-full object-cover border border-white/10 shrink-0"
                  />

                  <div>

                    <span className="badge font-mono bg-blue-500/15 text-blue-400">
                      {r.status.replace(/_/g, ' ').toUpperCase()}
                    </span>

                    <div className="mt-2 font-display font-medium">
                      {r.pickup_address}
                      {' → '}
                      {r.drop_address}
                    </div>

                    <div className="text-sm text-slate-400 mt-1 font-mono">
                      Scheduled:{' '}
                      {new Date(r.scheduled_time).toLocaleString()}
                    </div>

                    {/* Trip started time */}
                    {r.trip_started_at && (
                      <div className="text-sm text-teal-400 font-mono">
                        Started:{' '}
                        {new Date(r.trip_started_at).toLocaleString()}
                      </div>
                    )}

                    {/* Trip completed time */}
                    {r.trip_completed_at && (
                      <div className="text-sm text-teal-400 font-mono">
                        Completed:{' '}
                        {new Date(r.trip_completed_at).toLocaleString()}
                      </div>
                    )}

                    {/* Customer phone */}
                    <div className="text-sm text-slate-400 mt-1">
                      Customer: {r.customer_name} · {r.customer_phone}
                    </div>

                    {/* Emergency contact */}
                    <div className="text-sm text-slate-400">
                      Emergency contact: {r.emergency_contact_name} ·{' '}
                      {r.emergency_contact_phone}
                    </div>

                    {/* Customer live location */}
                    <div className="text-xs text-slate-500 mt-1 font-mono">
                      Live pin:{' '}
                      {Number(r.customer_lat).toFixed(5)},{' '}
                      {Number(r.customer_lng).toFixed(5)}
                    </div>

                  </div>
                </div>

                {/* Actions */}
                <div className="text-right space-y-2 shrink-0">

                  {/* Fare */}
                  <div className="text-lg font-bold text-safe-400 font-mono">
                    Rs. {r.estimated_fare}
                  </div>

                  {/* CALL CUSTOMER */}
                  {['assigned', 'en_route'].includes(r.status) && (
                    <button
                      onClick={() => callCustomer(r.customer_phone)}
                      className="btn-secondary !py-1.5 !px-3 text-sm block ml-auto"
                    >
                      📞 Call customer
                    </button>
                  )}

                  {/* START TRIP */}
                  {r.status === 'assigned' && (
                    <button
                      onClick={() => setStatus(r.id, 'en_route')}
                      className="btn-secondary !py-1.5 !px-3 text-sm block ml-auto"
                    >
                      🚗 Start trip
                    </button>
                  )}

                  {/* COMPLETE TRIP */}
                  {r.status === 'en_route' && (
                    <button
                      onClick={() => setStatus(r.id, 'completed')}
                      className="btn-primary !py-1.5 !px-3 text-sm block ml-auto"
                    >
                      ✓ Complete
                    </button>
                  )}

                  {/* CANCEL */}
                  {r.status === 'assigned' && (
                    <button
                      onClick={() =>
                        setStatus(r.id, 'cancelled_by_driver')
                      }
                      className="text-alert-500 text-sm hover:underline block ml-auto"
                    >
                      Cancel
                    </button>
                  )}

                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}



function AvailableRideCard({ ride: r, onAccept }) {
  return (
    <div className="ticket-dark p-5">

      <div className="flex items-start gap-4">

        <img
          src={r.customer_photo}
          alt=""
          className="h-16 w-16 rounded-full object-cover border border-white/10 shrink-0"
        />

        <div className="flex-1 min-w-0">

          <div className="flex items-center gap-2">

            <span className="font-display font-semibold">
              {r.customer_name}
            </span>

            <span className="text-xs text-slate-500 font-mono">
              ★ {r.customer_rating}
            </span>

          </div>

          <div className="text-sm text-slate-400 mt-0.5">
            {r.customer_phone}
          </div>

          <div className="mt-3 font-medium">
            {r.pickup_address}
            {' → '}
            {r.drop_address}
          </div>

          <div className="text-sm text-slate-400 mt-1 font-mono">
            {new Date(r.scheduled_time).toLocaleString()}
            {' · '}
            {r.distance_km} km
          </div>

          <div className="text-xs text-slate-500 mt-1 font-mono">
            Live pin:{' '}
            {Number(r.customer_lat).toFixed(5)},{' '}
            {Number(r.customer_lng).toFixed(5)}
          </div>

          <div className="text-xs text-slate-500">
            Emergency contact: {r.emergency_contact_name} ·{' '}
            {r.emergency_contact_phone}
          </div>

          {r.notes && (
            <div className="text-xs text-slate-500 mt-1 italic">
              "{r.notes}"
            </div>
          )}

        </div>

        <div className="text-right shrink-0">

          <div className="text-lg font-bold text-safe-400 font-mono">
            Rs. {r.estimated_fare}
          </div>

          <button
            onClick={onAccept}
            className="btn-primary mt-2 !py-1.5 !px-3 text-sm"
          >
            Accept
          </button>

        </div>
      </div>
    </div>
  );
}



function LiveLocationToggle() {
  const [enabled, setEnabled] = useState(false);
  const [status, setStatus] = useState('');
  const watchIdRef = useRef(null);

  const stopSharing = async () => {

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }

    setEnabled(false);
    setStatus('');

    try {
      await api.patch('/users/me/location', {
        sharing_enabled: false,
      });
    } catch {}
  };

  const startSharing = () => {

    if (!navigator.geolocation) {
      setStatus('Geolocation not supported on this device.');
      return;
    }

    setStatus('Getting your location…');

    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {

        const {
          latitude: lat,
          longitude: lng,
        } = pos.coords;

        try {

          await api.patch('/users/me/location', {
            sharing_enabled: true,
            lat,
            lng,
          });

          setStatus(
            `Sharing — last updated ${new Date().toLocaleTimeString()}`
          );

        } catch {

          setStatus('Could not update location.');

        }
      },

      () => {
        setStatus('Location permission denied.');
      },

      {
        enableHighAccuracy: true,
        maximumAge: 10000,
      }
    );

    setEnabled(true);
  };

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(
          watchIdRef.current
        );
      }
    };
  }, []);

  return (
    <div className="flex items-center gap-3">

      {status && (
        <span className="text-xs text-slate-500 font-mono hidden sm:inline">
          {status}
        </span>
      )}

      <button
        onClick={() =>
          enabled ? stopSharing() : startSharing()
        }
        className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition ${
          enabled
            ? 'bg-teal-500/15 text-teal-400 border border-teal-500/30'
            : 'bg-white/5 text-slate-300 border border-white/10'
        }`}
      >

        <span
          className={`h-2 w-2 rounded-full ${
            enabled
              ? 'bg-teal-400 animate-pulse'
              : 'bg-slate-500'
          }`}
        />

        {enabled
          ? 'Sharing live location'
          : 'Share live location'}

      </button>
    </div>
  );
}