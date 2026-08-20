
require('dotenv').config();
const mysql = require('mysql2/promise');
const { db, admin } = require('../config/db');

async function run() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST, port: process.env.DB_PORT,
    user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME,
    dateStrings: false,
  });

  console.log('Migrating users…');
  const [users] = await conn.query('SELECT * FROM users');
  for (const u of users) {
    const { id, created_at, updated_at, ...rest } = u;
    await db.collection('users').doc(String(id)).set({
      ...rest,
      created_at: created_at || admin.firestore.FieldValue.serverTimestamp(),
      updated_at: updated_at || admin.firestore.FieldValue.serverTimestamp(),
      fcm_token: rest.fcm_token || null,
    });
  }
  console.log(`✅ ${users.length} users migrated.`);

  console.log('Migrating rides…');
  const [rides] = await conn.query('SELECT * FROM rides');
  for (const r of rides) {
    const { id, customer_id, driver_id, created_at, updated_at, ...rest } = r;
    await db.collection('rides').doc(String(id)).set({
      ...rest,
      customer_id: String(customer_id),
      driver_id: driver_id ? String(driver_id) : null,
      created_at: created_at || admin.firestore.FieldValue.serverTimestamp(),
      updated_at: updated_at || admin.firestore.FieldValue.serverTimestamp(),
    });
  }
  console.log(`✅ ${rides.length} rides migrated.`);

  console.log('Migrating sos_alerts…');
  const [sos] = await conn.query('SELECT * FROM sos_alerts');
  for (const s of sos) {
    const { id, ride_id, triggered_by, ...rest } = s;
    await db.collection('sos_alerts').doc(String(id)).set({
      ...rest, ride_id: String(ride_id), triggered_by: String(triggered_by),
    });
  }
  console.log(`✅ ${sos.length} SOS alerts migrated.`);

  console.log('Migrating contact_messages…');
  const [messages] = await conn.query('SELECT * FROM contact_messages');
  for (const m of messages) {
    const { id, user_id, ...rest } = m;
    await db.collection('contact_messages').doc(String(id)).set({
      ...rest, user_id: user_id ? String(user_id) : null,
    });
  }
  console.log(`✅ ${messages.length} contact messages migrated.`);

  console.log('Migrating latest pricing_config…');
  const [[pricing]] = await conn.query('SELECT * FROM pricing_config ORDER BY id DESC LIMIT 1');
  if (pricing) {
    const { id, updated_by, updated_at, ...rest } = pricing;
    await db.collection('settings').doc('pricing').set({
      ...rest,
      updated_by: updated_by ? String(updated_by) : null,
      updated_at: updated_at || admin.firestore.FieldValue.serverTimestamp(),
    });
    console.log('✅ Pricing config migrated.');
  }

  await conn.end();
  console.log('🎉 Migration complete. Verify data in the Firebase Console, then you can remove DB_* vars and run "npm uninstall mysql2".');
  process.exit(0);
}

run().catch((err) => { console.error(err); process.exit(1); });