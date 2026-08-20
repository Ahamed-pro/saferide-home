const { db, admin } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');

function stripPassword(u) {
  const { password_hash, ...rest } = u;
  return rest;
}


exports.getPricing = asyncHandler(async (req, res) => {
  const doc = await db.collection('settings').doc('pricing').get();
  res.json({ pricing: doc.exists ? doc.data() : null });
});


exports.updatePricing = asyncHandler(async (req, res) => {
  const { base_fare, per_km_rate, min_fare, max_fare, night_surcharge_pct } = req.body;
  if ([base_fare, per_km_rate, min_fare, max_fare].some((v) => v === undefined)) {
    return res.status(400).json({ message: 'base_fare, per_km_rate, min_fare, and max_fare are required.' });
  }
  if (Number(min_fare) > Number(max_fare)) {
    return res.status(400).json({ message: 'min_fare cannot be greater than max_fare.' });
  }

  const pricing = {
    base_fare: Number(base_fare), per_km_rate: Number(per_km_rate),
    min_fare: Number(min_fare), max_fare: Number(max_fare),
    night_surcharge_pct: Number(night_surcharge_pct ?? 0),
    updated_by: req.user.id,
    updated_at: admin.firestore.FieldValue.serverTimestamp(),
  };


  await db.collection('settings').doc('pricing').set(pricing);
  await db.collection('pricing_history').add(pricing);

  res.json({ message: 'Pricing updated.', pricing });
});


exports.listUsers = asyncHandler(async (req, res) => {
  const { role } = req.query;
  let q = db.collection('users');
  if (role) q = q.where('role', '==', role);
  const snap = await q.orderBy('created_at', 'desc').get();
  res.json({ users: snap.docs.map((d) => stripPassword({ id: d.id, ...d.data() })) });
});


exports.pendingDrivers = asyncHandler(async (req, res) => {
  const snap = await db.collection('users')
    .where('role', '==', 'driver')
    .where('verification_status', '==', 'pending')
    .orderBy('created_at', 'asc')
    .get();
  res.json({ drivers: snap.docs.map((d) => stripPassword({ id: d.id, ...d.data() })) });
});


exports.verifyDriver = asyncHandler(async (req, res) => {
  const { decision, reason } = req.body;
  if (!['approved', 'rejected'].includes(decision)) {
    return res.status(400).json({ message: "decision must be 'approved' or 'rejected'." });
  }
  const ref = db.collection('users').doc(req.params.id);
  const snap = await ref.get();
  if (!snap.exists || snap.data().role !== 'driver') {
    return res.status(404).json({ message: 'Driver not found.' });
  }
  await ref.update({
    verification_status: decision,
    is_verified: decision === 'approved',
    rejection_reason: decision === 'rejected' ? (reason || 'Not specified') : null,
  });
  res.json({ message: `Driver ${decision}.` });
});


exports.setUserActive = asyncHandler(async (req, res) => {
  const { is_active } = req.body;
  await db.collection('users').doc(req.params.id).update({ is_active: !!is_active });
  res.json({ message: is_active ? 'User reactivated.' : 'User suspended.' });
});


exports.allRides = asyncHandler(async (req, res) => {
  const { status } = req.query;
  let q = db.collection('rides');
  if (status) q = q.where('status', '==', status);
  const snap = await q.orderBy('scheduled_time', 'desc').limit(500).get();

  const rides = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const userIds = [...new Set(rides.flatMap((r) => [r.customer_id, r.driver_id]).filter(Boolean))];
  const usersMap = new Map();
  if (userIds.length) {
    const snaps = await db.getAll(...userIds.map((id) => db.collection('users').doc(id)));
    snaps.forEach((s) => { if (s.exists) usersMap.set(s.id, s.data()); });
  }

  const enriched = rides.map((r) => ({
    ...r,
    customer_name: usersMap.get(r.customer_id)?.full_name,
    driver_name: r.driver_id ? usersMap.get(r.driver_id)?.full_name : null,
  }));

  res.json({ rides: enriched });
});


exports.activeSOS = asyncHandler(async (req, res) => {
  const snap = await db.collection('sos_alerts').where('status', '==', 'active').orderBy('created_at', 'desc').get();
  const alerts = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

  const rideIds = [...new Set(alerts.map((a) => a.ride_id))];
  const userIds = [...new Set(alerts.map((a) => a.triggered_by))];
  const [rideSnaps, userSnaps] = await Promise.all([
    rideIds.length ? db.getAll(...rideIds.map((id) => db.collection('rides').doc(id))) : [],
    userIds.length ? db.getAll(...userIds.map((id) => db.collection('users').doc(id))) : [],
  ]);
  const ridesMap = new Map(rideSnaps.filter((s) => s.exists).map((s) => [s.id, s.data()]));
  const usersMap = new Map(userSnaps.filter((s) => s.exists).map((s) => [s.id, s.data()]));

  const enriched = alerts.map((a) => {
    const ride = ridesMap.get(a.ride_id) || {};
    const user = usersMap.get(a.triggered_by) || {};
    return {
      ...a,
      pickup_address: ride.pickup_address, drop_address: ride.drop_address,
      full_name: user.full_name, phone: user.phone,
      emergency_contact_name: user.emergency_contact_name, emergency_contact_phone: user.emergency_contact_phone,
    };
  });

  res.json({ alerts: enriched });
});


exports.resolveSOS = asyncHandler(async (req, res) => {
  await db.collection('sos_alerts').doc(req.params.id).update({
    status: 'resolved', resolved_at: admin.firestore.FieldValue.serverTimestamp(),
  });
  res.json({ message: 'SOS alert marked resolved.' });
});


exports.stats = asyncHandler(async (req, res) => {
  const usersCol = db.collection('users');
  const ridesCol = db.collection('rides');

  const [
    totalUsersSnap, totalDriversSnap, pendingDriversSnap,
    totalRidesSnap, completedRidesSnap, activeSOSSnap, newMessagesSnap,
    completedRidesDocs,
  ] = await Promise.all([
    usersCol.where('role', '==', 'customer').count().get(),
    usersCol.where('role', '==', 'driver').where('is_verified', '==', true).count().get(),
    usersCol.where('role', '==', 'driver').where('verification_status', '==', 'pending').count().get(),
    ridesCol.count().get(),
    ridesCol.where('status', '==', 'completed').count().get(),
    db.collection('sos_alerts').where('status', '==', 'active').count().get(),
    db.collection('contact_messages').where('status', '==', 'new').count().get(),
    ridesCol.where('status', '==', 'completed').get(), // no SUM() aggregation yet — sum client-side
  ]);

  const revenue = completedRidesDocs.docs.reduce((sum, d) => sum + Number(d.data().final_fare || 0), 0);

  res.json({
    totalUsers: totalUsersSnap.data().count,
    totalDrivers: totalDriversSnap.data().count,
    pendingDrivers: pendingDriversSnap.data().count,
    totalRides: totalRidesSnap.data().count,
    completedRides: completedRidesSnap.data().count,
    activeSOS: activeSOSSnap.data().count,
    revenue,
    newMessages: newMessagesSnap.data().count,
  });
});


exports.listContactMessages = asyncHandler(async (req, res) => {
  const { status } = req.query;
  let q = db.collection('contact_messages');
  if (status) q = q.where('status', '==', status);
  const snap = await q.orderBy('created_at', 'desc').get();
  res.json({ messages: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
});


exports.updateContactMessage = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['new', 'read', 'resolved'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status value.' });
  }
  await db.collection('contact_messages').doc(req.params.id).update({ status });
  res.json({ message: 'Message updated.' });
});