import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import SOSButton from '../components/SOSButton';
import LiveTrackerMap from '../components/LiveTrackerMap';
import CallOverlay from '../components/CallOverlay';
import useCall from '../hooks/useCall';
import { getSocket } from '../services/socket';

const statusColor = {
  scheduled: 'bg-yellow-500/15 text-yellow-400',
  assigned: 'bg-blue-500/15 text-blue-400',
  en_route: 'bg-purple-500/15 text-purple-400',
  completed: 'bg-teal-500/15 text-teal-400',
  cancelled_by_customer: 'bg-slate-500/15 text-slate-400',
  cancelled_by_driver: 'bg-slate-500/15 text-slate-400',
  no_show: 'bg-alert-500/15 text-alert-500',
};

export default function CustomerDashboard() {
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const call = useCall();

  const load = async () => {
    setLoading(true);
    const { data } = await api.get('/rides/mine');
    setRides(data.rides);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const onUpdate = () => load();
    socket.on('ride_update', onUpdate);
    return () => socket.off('ride_update', onUpdate);
  }, []);

  const cancel = async (id) => {
    if (!window.confirm('Cancel this pre-booked ride?')) return;
    await api.patch(`/rides/${id}/status`, { status: 'cancelled_by_customer' });
    load();
  };

  const activeRide = rides.find((r) => ['assigned', 'en_route'].includes(r.status));

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-bold">Your rides</h1>
        <Link to="/book" className="btn-primary">+ Pre-book a ride</Link>
      </div>

      {loading ? (
        <p className="text-slate-400">Loading…</p>
      ) : rides.length === 0 ? (
        <div className="card p-10 text-center text-slate-400">
          No rides yet. Planning a night out? <Link to="/book" className="text-safe-400 underline">Pre-book your safe ride home</Link>.
        </div>
      ) : (
        <div className="space-y-4">
          {rides.map((r) => <RideCard key={r.id} ride={r} onCancel={() => cancel(r.id)} />)}
        </div>
      )}

      {activeRide && <SOSButton rideId={activeRide.id} />}

      <CallOverlay
        callState={call.callState}
        peerInfo={call.peerInfo}
        onAccept={call.acceptCall}
        onDecline={call.declineCall}
        onEnd={call.endCall}
        remoteAudioRef={call.remoteAudioRef}
      />
    </div>
  );
}

function RideCard({ ride: r, onCancel }) {
  const showTracking = r.driver_id && ['assigned', 'en_route'].includes(r.status);
  return (
    <div className="ticket-dark p-5">
      <div className="flex items-start justify-between">
        <div>
          <span className={`badge font-mono ${statusColor[r.status] || 'bg-white/10 text-slate-300'}`}>{r.status.replace(/_/g, ' ').toUpperCase()}</span>
          <div className="mt-2 font-display font-medium">{r.pickup_address} → {r.drop_address}</div>
          <div className="text-sm text-slate-400 mt-1 font-mono">
            Scheduled: {new Date(r.scheduled_time).toLocaleString()} · {r.distance_km} km
          </div>
          {r.trip_started_at && <div className="text-sm text-teal-400 font-mono">Started: {new Date(r.trip_started_at).toLocaleString()}</div>}
          {r.trip_completed_at && <div className="text-sm text-teal-400 font-mono">Completed: {new Date(r.trip_completed_at).toLocaleString()}</div>}
          {r.driver_name && (
            <div className="text-sm text-slate-400 mt-1">
              Driver: {r.driver_name} · {r.driver_phone} · {r.vehicle_make_model} ({r.vehicle_plate_no})
            </div>
          )}
        </div>
        <div className="text-right">
          <div className="text-lg font-bold text-safe-400 font-mono">Rs. {r.estimated_fare}</div>
          {r.status === 'scheduled' && (
            <button onClick={onCancel} className="text-alert-500 text-sm hover:underline mt-2">Cancel</button>
          )}
        </div>
      </div>

      {showTracking && <DriverTracker rideId={r.id} sharingHint={r.driver_sharing_location} />}
    </div>
  );
}

function DriverTracker({ rideId, sharingHint }) {
  const [loc, setLoc] = useState(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let mounted = true;
    const poll = async () => {
      try {
        const { data } = await api.get(`/rides/${rideId}/driver-location`);
        if (mounted) { setLoc(data); setChecked(true); }
      } catch {
        if (mounted) setChecked(true);
      }
    };
    poll();
    const t = setInterval(poll, 10000);
    return () => { mounted = false; clearInterval(t); };
  }, [rideId]);

  if (!checked) return null;

  return (
    <div className="ticket-dashed mt-4 pt-4">
      <div className="eyebrow mb-1">Driver location</div>
      {loc?.sharing ? (
        <>
          <p className="text-sm text-teal-400 font-mono mb-2">updated {new Date(loc.updated_at).toLocaleTimeString()}</p>
          <LiveTrackerMap lat={Number(loc.lat)} lng={Number(loc.lng)} />
        </>
      ) : (
        <p className="text-sm text-slate-500">
          {sharingHint ? 'Waiting for your driver\'s next location update…' : 'Your driver is not currently sharing their live location.'}
        </p>
      )}
    </div>
  );
}