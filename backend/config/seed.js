
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { db, admin } = require('./db');

(async () => {
  try {
   
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;
    const phone = process.env.ADMIN_PHONE || '0000000000';

    if (!email || !password) {
      throw new Error(
        'ADMIN_EMAIL and ADMIN_PASSWORD must be set in the environment.'
      );
    }

    const existing = await db
      .collection('users')
      .where('email', '==', email)
      .limit(1)
      .get();

    if (existing.empty) {
      const password_hash = await bcrypt.hash(password, 10);

      await db.collection('users').add({
        role: 'admin',
        full_name: 'Platform Admin',
        email,
        phone,
        password_hash,
        profile_photo_url: '/uploads/default-admin.png',
        is_verified: true,
        verification_status: 'approved',
        is_active: true,
        rating_avg: 5.0,
        location_sharing_enabled: false,
        created_at: admin.firestore.FieldValue.serverTimestamp(),
        updated_at: admin.firestore.FieldValue.serverTimestamp(),
      });

      console.log('✅ Admin account created:', email);
    } else {
      console.log('Admin already exists.');
    }

    // Default pricing
    const pricingDoc = await db.collection('settings').doc('pricing').get();

    if (!pricingDoc.exists) {
      await db.collection('settings').doc('pricing').set({
        base_fare: 0,
        per_km_rate: 20,
        min_fare: 0,
        max_fare: 999999,
        night_surcharge_pct: 0,
        updated_at: admin.firestore.FieldValue.serverTimestamp(),
      });

      console.log('✅ Default pricing config created.');
    } else {
      console.log('Pricing config already exists.');
    }

    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  }
})();