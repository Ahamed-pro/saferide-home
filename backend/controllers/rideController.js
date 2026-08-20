const { db, admin } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const { calculateFare, haversineKm } = require('../utils/fare');
const { getRoadDistanceKm } = require('../utils/osrm');
const { sendPushToTokens } = require('../utils/push');

const MIN_PREBOOK_MINUTES = Number(process.env.MIN_PREBOOK_MINUTES) || 30;
const MAX_PREBOOK_DAYS = Number(process.env.MAX_PREBOOK_DAYS) || 14;
const NEARBY_RADIUS_KM = Number(process.env.NEARBY_RADIUS_KM) || 5;
const LIVE_LOCATION_STALE_MINUTES = Number(process.env.LIVE_LOCATION_STALE_MINUTES) || 20;

async function getActivePricing() {
  const doc = await db.collection('settings').doc('pricing').get();
  if (!doc.exists) {
    throw new Error('Pricing config not found. Run "npm run seed" to create the default settings/pricing document.');
  }
  return doc.data();
}


async function getDistanceKm(lat1, lng1, lat2, lng2) {
  try {
    return { distanceKm: await getRoadDistanceKm(lat1, lng1, lat2, lng2), source: 'osrm' };
  } catch (err) {
    console.error('[OSRM] falling back to straight-line estimate:', err.message);
    const padded = Math.round(haversineKm(lat1, lng1, lat2, lng2) * 1.3 * 100) / 100;
    return { distanceKm: padded, source: 'fallback' };
  }
}


async function getUsersMap(ids) {
  const uniqueIds = [...new Set(ids.filter(Boolean))];
  if (!uniqueIds.length) return new Map();
  const refs = uniqueIds.map((id) => db.collection('users').doc(id));
  const snaps = await db.getAll(...refs);
  const map = new Map();
  snaps.forEach((snap) => { if (snap.exists) map.set(snap.id, { id: snap.id, ...snap.data() }); });
  return map;
}


exports.estimateFare = asyncHandler(async (req, res) => {
  const { pickup_lat, pickup_lng, drop_lat, drop_lng, scheduled_time } = req.body;
  if ([pickup_lat, pickup_lng, drop_lat, drop_lng, scheduled_time].some((v) => v === undefined)) {
    return res.status(400).json({ message: 'pickup/drop coordinates and scheduled_time are required.' });
  }

  const { distanceKm, source } = await getDistanceKm(pickup_lat, pickup_lng, drop_lat, drop_lng);
  const pricing = await getActivePricing();
  const { fare, isNight, rate_used } = calculateFare({ distanceKm, pricing, scheduledTime: scheduled_time });

  res.json({
    distance_km: distanceKm,
    distance_source: source,
    estimated_fare: fare,
    night_surcharge_applied: isNight,
    rate_used_per_km: rate_used,
  });
});


exports.nearbyDrivers = asyncHandler(async (req, res) => {
  const { lat, lng, radius_km } = req.query;
  if (lat === undefined || lng === undefined) {
    return res.status(400).json({ message: 'lat and lng query parameters are required.' });
  }
  const radius = radius_km ? Number(radius_km) : NEARBY_RADIUS_KM;
  const staleThreshold = new Date(Date.now() - LIVE_LOCATION_STALE_MINUTES * 60000);


  const snap = await db.collection('users')
    .where('role', '==', 'driver')
    .where('is_verified', '==', true)
    .where('is_active', '==', true)
    .where('location_sharing_enabled', '==', true)
    .where('live_location_updated_at', '>=', staleThreshold)
    .get();

  const nearby = snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((u) => u.live_lat != null && u.live_lng != null)
    .map((u) => ({
      id: u.id,
      full_name: u.full_name,
      profile_photo_url: u.profile_photo_url,
      vehicle_make_model: u.vehicle_make_model,
      vehicle_plate_no: u.vehicle_plate_no,
      rating_avg: u.rating_avg,
      distance_km: haversineKm(Number(lat), Number(lng), Number(u.live_lat), Number(u.live_lng)),
      last_updated: u.live_location_updated_at,
    }))
    .filter((d) => d.distance_km <= radius)
    .sort((a, b) => a.distance_km - b.distance_km);

  res.json({ drivers: nearby, radius_km: radius });
});


exports.createRide = asyncHandler(async (req, res) => {
  const customerId = req.user.id;
  const {
    pickup_address, pickup_lat, pickup_lng,
    drop_address, drop_lat, drop_lng,
    customer_lat, customer_lng,
    scheduled_time, notes,
  } = req.body;

  if (!pickup_address || !drop_address || !scheduled_time ||
      [pickup_lat, pickup_lng, drop_lat, drop_lng].some((v) => v === undefined)) {
    return res.status(400).json({ message: 'Pickup, drop, coordinates, and scheduled_time are all required.' });
  }
  if (customer_lat === undefined || customer_lng === undefined || customer_lat === null || customer_lng === null) {
    return res.status(400).json({
      message: 'Sharing your live location is required to book a ride. Please allow location access and try again.',
    });
  }

  const now = new Date();
  const scheduled = new Date(scheduled_time);
  const minAllowed = new Date(now.getTime() + MIN_PREBOOK_MINUTES * 60000);
  const maxAllowed = new Date(now.getTime() + MAX_PREBOOK_DAYS * 24 * 60 * 60000);

  if (isNaN(scheduled.getTime())) {
    return res.status(400).json({ message: 'scheduled_time is not a valid date/time.' });
  }
  if (scheduled < minAllowed) {
    return res.status(400).json({
      message: `SafeRide Home is pre-booking only. Please schedule your ride at least ${MIN_PREBOOK_MINUTES} minutes in advance — book before you head out, not after you're already drunk.`,
    });
  }
  if (scheduled > maxAllowed) {
    return res.status(400).json({ message: `Rides can only be scheduled up to ${MAX_PREBOOK_DAYS} days in advance.` });
  }

  const { distanceKm } = await getDistanceKm(pickup_lat, pickup_lng, drop_lat, drop_lng);
  const pricing = await getActivePricing();
  const { fare } = calculateFare({ distanceKm, pricing, scheduledTime: scheduled_time });

  const rideDoc = {
    customer_id: customerId,
    driver_id: null,
    pickup_address, pickup_lat, pickup_lng,
    drop_address, drop_lat, drop_lng,
    customer_lat, customer_lng,
    customer_location_captured_at: admin.firestore.FieldValue.serverTimestamp(),
    distance_km: distanceKm,
    scheduled_time: scheduled,
    trip_started_at: null,
    trip_completed_at: null,
    base_fare_snapshot: pricing.base_fare,
    per_km_rate_snapshot: pricing.per_km_rate,
    estimated_fare: fare,
    final_fare: null,
    notes: notes || null,
    status: 'scheduled',
    is_sos_triggered: false,
    created_at: admin.firestore.FieldValue.serverTimestamp(),
    updated_at: admin.firestore.FieldValue.serverTimestamp(),
  };

  const ref = await db.collection('rides').add(rideDoc);
  const ride = { id: ref.id, ...rideDoc, scheduled_time: scheduled };

  const io = req.app.get('io');
  if (io) {
    io.to('drivers').emit('new_ride', {
      id: ride.id, pickup_address, drop_address, distance_km: distanceKm, estimated_fare: fare, scheduled_time: scheduled,
    });
  }

  try {
    const tokenSnap = await db.collection('users')
      .where('role', '==', 'driver')
      .where('is_verified', '==', true)
      .where('is_active', '==', true)
      .get();
    const tokens = tokenSnap.docs.map((d) => d.data().fcm_token).filter(Boolean);
    if (tokens.length) {
      sendPushToTokens(tokens, {
        title: '🚕 New Ride Available',
        body: `Pickup: ${pickup_address} → ${drop_address} (${distanceKm} km)`,
        data: { ride_id: ride.id, type: 'new_ride' },
      }).catch((err) => console.error('[push] new ride notification failed:', err.message));
    }
  } catch (err) {
    console.error('[push] could not look up driver tokens:', err.message);
  }

  res.status(201).json({ message: 'Ride pre-booked successfully. Drink responsibly — your safe ride is scheduled!', ride });
});


exports.myRides = asyncHandler(async (req, res) => {
  const snap = await db.collection('rides')
    .where('customer_id', '==', req.user.id)
    .orderBy('scheduled_time', 'desc')
    .get();

  const rides = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const driversMap = await getUsersMap(rides.map((r) => r.driver_id));

  const enriched = rides.map((r) => {
    const d = r.driver_id ? driversMap.get(r.driver_id) : null;
    return {
      ...r,
      driver_name: d?.full_name || null,
      driver_phone: d?.phone || null,
      vehicle_make_model: d?.vehicle_make_model || null,
      vehicle_plate_no: d?.vehicle_plate_no || null,
      driver_photo: d?.profile_photo_url || null,
      driver_rating: d?.rating_avg || null,
      driver_sharing_location: d?.location_sharing_enabled || false,
    };
  });

  res.json({ rides: enriched });
});


exports.availableRides = asyncHandler(async (req, res) => {
  const snap = await db.collection('rides')
    .where('status', '==', 'scheduled')
    .where('driver_id', '==', null)
    .orderBy('scheduled_time', 'asc')
    .get();

  const rides = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const customersMap = await getUsersMap(rides.map((r) => r.customer_id));

  const enriched = rides.map((r) => {
    const c = customersMap.get(r.customer_id);
    return {
      ...r,
      customer_name: c?.full_name, customer_phone: c?.phone, customer_photo: c?.profile_photo_url,
      customer_rating: c?.rating_avg,
      emergency_contact_name: c?.emergency_contact_name, emergency_contact_phone: c?.emergency_contact_phone,
    };
  });

  res.json({ rides: enriched });
});


exports.driverRides = asyncHandler(async (req, res) => {
  const snap = await db.collection('rides')
    .where('driver_id', '==', req.user.id)
    .orderBy('scheduled_time', 'desc')
    .get();

  const rides = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const customersMap = await getUsersMap(rides.map((r) => r.customer_id));

  const enriched = rides.map((r) => {
    const c = customersMap.get(r.customer_id);
    return {
      ...r,
      customer_name: c?.full_name, customer_phone: c?.phone, customer_photo: c?.profile_photo_url,
      customer_rating: c?.rating_avg,
      emergency_contact_name: c?.emergency_contact_name, emergency_contact_phone: c?.emergency_contact_phone,
    };
  });

  res.json({ rides: enriched });
});


exports.acceptRide = asyncHandler(async (req, res) => {
  const rideId = req.params.id;
  const rideRef = db.collection('rides').doc(rideId);
  let customerId;

  try {
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(rideRef);
      if (!snap.exists) { const e = new Error('Ride not found.'); e.status = 404; throw e; }
      const ride = snap.data();
      if (ride.status !== 'scheduled' || ride.driver_id) {
        const e = new Error('This ride has already been assigned or is no longer available.'); e.status = 409; throw e;
      }
      customerId = ride.customer_id;
      tx.update(rideRef, {
        driver_id: req.user.id, status: 'assigned', updated_at: admin.firestore.FieldValue.serverTimestamp(),
      });
    });
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message || 'Could not accept ride.' });
  }

  const io = req.app.get('io');
  if (io) io.to(`user:${customerId}`).emit('ride_update', { ride_id: rideId, status: 'assigned' });

  res.json({ message: 'Ride accepted. Please arrive on time for pickup.' });
});


exports.updateStatus = asyncHandler(async (req, res) => {
  const rideId = req.params.id;
  const { status } = req.body;
  const allowed = ['en_route', 'completed', 'cancelled_by_customer', 'cancelled_by_driver', 'no_show'];
  if (!allowed.includes(status)) return res.status(400).json({ message: 'Invalid status value.' });

  const rideRef = db.collection('rides').doc(rideId);
  const snap = await rideRef.get();
  if (!snap.exists) return res.status(404).json({ message: 'Ride not found.' });
  const ride = snap.data();

  const isOwner = ride.customer_id === req.user.id || ride.driver_id === req.user.id;
  if (!isOwner && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'You are not part of this ride.' });
  }

  const update = { status, updated_at: admin.firestore.FieldValue.serverTimestamp() };
  if (status === 'en_route') {
    update.trip_started_at = admin.firestore.FieldValue.serverTimestamp();
  } else if (status === 'completed') {
    update.final_fare = ride.estimated_fare;
    update.trip_completed_at = admin.firestore.FieldValue.serverTimestamp();
  } else {
    update.final_fare = ride.final_fare ?? null;
  }

  await rideRef.update(update);

  const io = req.app.get('io');
  if (io) {
    const notifyUserId = req.user.id === ride.customer_id ? ride.driver_id : ride.customer_id;
    if (notifyUserId) io.to(`user:${notifyUserId}`).emit('ride_update', { ride_id: rideId, status });
  }

  res.json({ message: `Ride marked as ${status}.` });
});

exports.triggerSOS = asyncHandler(async (req, res) => {
  const rideId = req.params.id;
  const { lat, lng, message } = req.body;

  const rideRef = db.collection('rides').doc(rideId);
  const snap = await rideRef.get();
  if (!snap.exists) return res.status(404).json({ message: 'Ride not found.' });
  const ride = snap.data();

  const isOwner = ride.customer_id === req.user.id || ride.driver_id === req.user.id;
  if (!isOwner) return res.status(403).json({ message: 'You are not part of this ride.' });

  await rideRef.update({ is_sos_triggered: true });
  await db.collection('sos_alerts').add({
    ride_id: rideId,
    triggered_by: req.user.id,
    lat: lat || null,
    lng: lng || null,
    message: message || null,
    status: 'active',
    created_at: admin.firestore.FieldValue.serverTimestamp(),
    resolved_at: null,
  });

  console.log(`🚨 SOS TRIGGERED on ride #${rideId} by user #${req.user.id}`);
  res.status(201).json({ message: 'SOS alert sent. Emergency contact and admin have been notified.' });
});

exports.getDriverLocation = asyncHandler(async (req, res) => {
  const rideId = req.params.id;
  const rideSnap = await db.collection('rides').doc(rideId).get();
  if (!rideSnap.exists) return res.status(404).json({ message: 'Ride not found.' });
  const ride = rideSnap.data();
  if (ride.customer_id !== req.user.id) {
    return res.status(403).json({ message: 'You are not part of this ride.' });
  }
  if (!ride.driver_id || !['assigned', 'en_route'].includes(ride.status)) {
    return res.status(400).json({ message: 'This ride does not have an active driver to track yet.' });
  }

  const driverSnap = await db.collection('users').doc(ride.driver_id).get();
  const driver = driverSnap.data();

  if (!driver.location_sharing_enabled || !driver.live_lat || !driver.live_lng) {
    return res.json({ sharing: false, message: 'Your driver is not currently sharing their live location.' });
  }

  res.json({
    sharing: true,
    lat: driver.live_lat,
    lng: driver.live_lng,
    updated_at: driver.live_location_updated_at,
  });
});