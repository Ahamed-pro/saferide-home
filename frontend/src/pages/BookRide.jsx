import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import RideMap from '../components/RideMap';

function minDateTimeLocal() {
  const d = new Date(Date.now() + 30 * 60000);
  d.setSeconds(0, 0);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}


async function nominatimSearch(query) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=lk&viewbox=79.70,7.05,80.05,6.75&bounded=1&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error('Search failed.');
  return res.json();
}

async function nominatimReverse(lat, lng) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) return '';
    const data = await res.json();
    return data?.display_name || '';
  } catch {
    return '';
  }
}

export default function BookRide() {
  const navigate = useNavigate();

  const [locStatus, setLocStatus] = useState('idle'); 
  const [liveLocation, setLiveLocation] = useState(null);
  const [nearbyDrivers, setNearbyDrivers] = useState(null);
  const [locError, setLocError] = useState('');

  const [pickup, setPickup] = useState({ lat: '', lng: '', address: '' });
  const [drop, setDrop] = useState({ lat: '', lng: '', address: '' });
  const [activeField, setActiveField] = useState('pickup');
  const [scheduledTime, setScheduledTime] = useState(minDateTimeLocal());
  const [notes, setNotes] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const [estimate, setEstimate] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [booking, setBooking] = useState(false);

  
  const shareLocation = () => {
    setLocError(''); setLocStatus('requesting');
    if (!navigator.geolocation) {
      setLocStatus('denied');
      setLocError('Your browser does not support location sharing. Please use a different browser or device to book.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setLiveLocation({ lat, lng });
        setLocStatus('granted');

        if (!pickup.lat) {
          const address = await nominatimReverse(lat, lng);
          setPickup({ lat, lng, address: address || 'My current location' });
        }

        try {
          const { data } = await api.get('/rides/nearby-drivers', { params: { lat, lng } });
          setNearbyDrivers(data.drivers);
        } catch {
          setNearbyDrivers([]);
        }
      },
      (err) => {
        setLocStatus('denied');
        setLocError(
          err.code === err.PERMISSION_DENIED
            ? 'Location access was denied. SafeRide Home requires your live location to book a ride — please enable it in your browser settings and try again.'
            : 'Could not get your location. Please check your device settings and try again.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleMapPick = async (field, lat, lng) => {
    const setter = field === 'pickup' ? setPickup : setDrop;
    setter((prev) => ({ ...prev, lat, lng })); 
    setEstimate(null);
    const address = await nominatimReverse(lat, lng);
    setter((prev) => ({ lat, lng, address: address || prev.address || `${lat.toFixed(5)}, ${lng.toFixed(5)}` }));
  };

  const runSearch = async (e) => {
    e?.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      setSearchResults(await nominatimSearch(searchQuery));
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const selectSearchResult = (r) => {
    setSearchResults([]);
    setSearchQuery('');
    handleMapPick(activeField, Number(r.lat), Number(r.lon));
  };

  const getEstimate = async () => {
    setError(''); setEstimate(null);
    if (!pickup.lat || !drop.lat) {
      setError('Set both a pickup and a drop-off point on the map to get a fare estimate.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/rides/estimate', {
        pickup_lat: pickup.lat, pickup_lng: pickup.lng,
        drop_lat: drop.lat, drop_lng: drop.lng,
        scheduled_time: scheduledTime,
      });
      setEstimate(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not estimate fare.');
    } finally {
      setLoading(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');

    if (locStatus !== 'granted' || !liveLocation) {
      setError('Please share your live location before booking — it\'s required so your driver can find you.');
      return;
    }
    if (!pickup.lat || !drop.lat) {
      setError('Please set both a pickup and a drop-off point on the map.');
      return;
    }
    if (!pickup.address || !drop.address) {
      setError('Please wait a moment for both addresses to finish loading, then try again.');
      return;
    }

    setBooking(true);
    try {
      await api.post('/rides', {
        pickup_address: pickup.address, pickup_lat: pickup.lat, pickup_lng: pickup.lng,
        drop_address: drop.address, drop_lat: drop.lat, drop_lng: drop.lng,
        customer_lat: liveLocation.lat, customer_lng: liveLocation.lng,
        scheduled_time: scheduledTime, notes,
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not book ride.');
    } finally {
      setBooking(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="card p-8">
        <h1 className="font-display text-2xl font-bold mb-1">Pre-book your ride home</h1>
        <p className="text-slate-400 text-sm mb-6">
          Schedule at least 30 minutes ahead. Decide your route <span className="text-safe-400 font-medium">before</span> you start drinking.
        </p>

        {/* ---- Step 1: mandatory live location ---- */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <label className="label !mb-0">Your live location <span className="text-alert-500">*</span></label>
            {locStatus === 'granted' && <span className="badge bg-teal-500/15 text-teal-400 font-mono">SHARED</span>}
          </div>

          {locStatus !== 'granted' && (
            <div className="mt-2">
              <button type="button" onClick={shareLocation} disabled={locStatus === 'requesting'} className="btn-primary w-full">
                {locStatus === 'requesting' ? 'Getting your location…' : '📍 Share my live location'}
              </button>
              <p className="text-xs text-slate-500 mt-1.5">Required so your driver can find you precisely. We only use this for your booking.</p>
              {locError && <div className="bg-alert-500/10 border border-alert-500/30 text-alert-500 text-sm rounded-xl px-3 py-2 mt-2">{locError}</div>}
            </div>
          )}

          {locStatus === 'granted' && liveLocation && (
            <div className="ticket-dark p-4 mt-2 font-mono text-xs text-slate-400">
              Captured: {liveLocation.lat.toFixed(5)}, {liveLocation.lng.toFixed(5)}
            </div>
          )}

          {locStatus === 'granted' && nearbyDrivers !== null && (
            <div className="mt-3">
              <div className="eyebrow mb-2">Nearby available drivers</div>
              {nearbyDrivers.length === 0 ? (
                <p className="text-sm text-slate-500">No drivers are currently sharing their live location nearby. Your booking will still be visible to all verified drivers once confirmed.</p>
              ) : (
                <div className="space-y-2">
                  {nearbyDrivers.map((d) => (
                    <div key={d.id} className="flex items-center gap-3 bg-white/[0.03] border border-white/10 rounded-xl p-3">
                      <img src={d.profile_photo_url} alt="" className="h-10 w-10 rounded-full object-cover border border-white/10" />
                      <div className="flex-1">
                        <div className="text-sm font-medium">{d.full_name}</div>
                        <div className="text-xs text-slate-500">{d.vehicle_make_model} · {d.vehicle_plate_no}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-mono text-safe-400">{d.distance_km} km</div>
                        <div className="text-xs text-slate-500">★ {d.rating_avg}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {error && <div className="bg-alert-500/10 border border-alert-500/30 text-alert-500 text-sm rounded-xl px-3 py-2 mb-4">{error}</div>}

        <form onSubmit={submit} className="space-y-4">
          {/* ---- Step 2: pick pickup + drop on an accurate OpenStreetMap of Colombo ---- */}
          <div>
            <label className="label">Set pickup &amp; drop-off</label>
            <div className="flex gap-2 mb-2">
              <button type="button" onClick={() => setActiveField('pickup')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium ${activeField === 'pickup' ? 'bg-safe-400 text-night-950' : 'bg-white/5 text-slate-300'}`}>
                📍 Setting: Pickup
              </button>
              <button type="button" onClick={() => setActiveField('drop')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium ${activeField === 'drop' ? 'bg-safe-400 text-night-950' : 'bg-white/5 text-slate-300'}`}>
                🏠 Setting: Drop-off
              </button>
            </div>

            <div className="flex gap-2 mb-2">
              <input
                className="input flex-1"
                placeholder={`Search for the ${activeField} address…`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') runSearch(e); }}
              />
              <button type="button" className="btn-secondary !px-3" onClick={runSearch} disabled={searching}>{searching ? '…' : 'Search'}</button>
            </div>
            {searchResults.length > 0 && (
              <div className="ticket-dark mb-2 max-h-40 overflow-y-auto divide-y divide-white/5">
                {searchResults.map((r) => (
                  <button type="button" key={r.place_id} onClick={() => selectSearchResult(r)}
                    className="w-full text-left px-3 py-2 text-sm text-slate-300 hover:bg-white/5">
                    {r.display_name}
                  </button>
                ))}
              </div>
            )}

            <RideMap pickup={pickup} drop={drop} activeField={activeField} onPick={handleMapPick} />
            <p className="text-xs text-slate-500 mt-1.5">Tap the map or drag a pin to fine-tune the exact spot. Standard pin = pickup, marked pin = drop-off.</p>

            <div className="mt-3 space-y-1.5 text-sm">
              <div className="flex items-center gap-2">
                <span className="text-slate-500 w-14 shrink-0">Pickup:</span>
                <span className="text-slate-300 truncate">{pickup.address || 'Not set yet'}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-slate-500 w-14 shrink-0">Drop-off:</span>
                <span className="text-slate-300 truncate">{drop.address || 'Not set yet'}</span>
              </div>
            </div>
          </div>

          <div>
            <label className="label">Scheduled pickup time</label>
            <input className="input" type="datetime-local" required min={minDateTimeLocal()} value={scheduledTime} onChange={(e) => setScheduledTime(e.target.value)} />
            <p className="text-xs text-slate-500 mt-1">Must be at least 30 minutes from now — SafeRide Home is pre-book only.</p>
          </div>

          <div>
            <label className="label">Notes for driver (optional)</label>
            <input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Will be waiting outside the main entrance" />
          </div>

          <button type="button" onClick={getEstimate} disabled={loading} className="btn-secondary w-full">
            {loading ? 'Calculating road distance…' : 'Get fare estimate'}
          </button>

          {estimate && (
            <div className="ticket-dark p-4 flex items-center justify-between">
              <div>
                <div className="text-sm text-slate-400 font-mono">
                  {estimate.distance_km} km real road distance {estimate.night_surcharge_applied && '· 🌙 night surcharge applied'}
                </div>
                <div className="text-2xl font-bold text-safe-400 font-mono">Rs. {estimate.estimated_fare}</div>
                <div className="text-xs text-slate-500 mt-1">Rs. {estimate.rate_used_per_km}/km {estimate.night_surcharge_applied ? '(night rate)' : '(day rate)'}</div>
              </div>
            </div>
          )}

          <button className="btn-primary w-full" disabled={booking || locStatus !== 'granted'}>
            {booking ? 'Booking…' : locStatus !== 'granted' ? 'Share your location to continue' : 'Confirm pre-booking'}
          </button>
        </form>
      </div>
    </div>
  );
}