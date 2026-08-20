const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const { db, admin } = require('../config/db');
const upload = require('../middleware/upload');


router.patch('/me', requireAuth, async (req, res) => {
  const { full_name, emergency_contact_name, emergency_contact_phone } = req.body;
  const update = { updated_at: admin.firestore.FieldValue.serverTimestamp() };
  if (full_name !== undefined) update.full_name = full_name;
  if (emergency_contact_name !== undefined) update.emergency_contact_name = emergency_contact_name;
  if (emergency_contact_phone !== undefined) update.emergency_contact_phone = emergency_contact_phone;
  await db.collection('users').doc(req.user.id).update(update);
  res.json({ message: 'Profile updated.' });
});

router.patch('/me/photo', requireAuth, upload.single('profile_photo'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No photo provided.' });
  const url = `/uploads/${req.file.filename}`;
  await db.collection('users').doc(req.user.id).update({ profile_photo_url: url });
  res.json({ message: 'Profile photo updated.', profile_photo_url: url });
});

router.patch('/me/location', requireAuth, async (req, res) => {
  if (req.user.role !== 'driver') {
    return res.status(403).json({ message: 'Only drivers can share a live location.' });
  }
  const { sharing_enabled, lat, lng } = req.body;
  if (sharing_enabled === undefined) {
    return res.status(400).json({ message: 'sharing_enabled is required.' });
  }

  if (sharing_enabled) {
    if (lat === undefined || lng === undefined) {
      return res.status(400).json({ message: 'lat and lng are required when enabling location sharing.' });
    }
    await db.collection('users').doc(req.user.id).update({
      location_sharing_enabled: true, live_lat: lat, live_lng: lng,
      live_location_updated_at: admin.firestore.FieldValue.serverTimestamp(),
    });
  } else {
    await db.collection('users').doc(req.user.id).update({ location_sharing_enabled: false });
  }

  res.json({ message: sharing_enabled ? 'Live location sharing enabled.' : 'Live location sharing turned off.' });
});


router.patch('/me/fcm-token', requireAuth, async (req, res) => {
  const { fcm_token } = req.body;
  if (!fcm_token) return res.status(400).json({ message: 'fcm_token is required.' });
  await db.collection('users').doc(req.user.id).update({ fcm_token });
  res.json({ message: 'Push token saved.' });
});

module.exports = router;