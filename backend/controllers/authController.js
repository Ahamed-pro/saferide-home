const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db, admin } = require('../config/db');
const { sendWelcomeEmail } = require('../utils/email');

function signToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function publicUser(u) {
  const { password_hash, reset_code, reset_code_expires, ...rest } = u;
  return rest;
}


exports.register = async (req, res) => {
  try {
    const {
      role = 'customer', full_name, email, phone, password,
      emergency_contact_name, emergency_contact_phone,
      license_number, vehicle_make_model, vehicle_plate_no,
    } = req.body;

    if (!full_name || !email || !phone || !password) {
      return res.status(400).json({ message: 'Full name, email, phone, and password are required.' });
    }

    const profilePhoto = req.files?.profile_photo?.[0];
    if (!profilePhoto) {
      return res.status(400).json({ message: 'A profile photo is mandatory for registration (safety/KYC requirement).' });
    }

    if (role === 'customer' && (!emergency_contact_name || !emergency_contact_phone)) {
      return res.status(400).json({ message: 'Emergency contact name and phone are mandatory for customers.' });
    }

    let licensePhotoUrl = null;
    let vehiclePhotoUrl = null;
    if (role === 'driver') {
      const licensePhoto = req.files?.license_photo?.[0];
      const vehiclePhoto = req.files?.vehicle_photo?.[0];
      if (!licensePhoto || !vehiclePhoto || !license_number || !vehicle_make_model || !vehicle_plate_no) {
        return res.status(400).json({
          message: 'Drivers must provide license number, license photo, vehicle details, and vehicle photo for verification.',
        });
      }
      licensePhotoUrl = `/uploads/${licensePhoto.filename}`;
      vehiclePhotoUrl = `/uploads/${vehiclePhoto.filename}`;
    }

    if (!['customer', 'driver'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role. Admin accounts cannot self-register.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = phone.trim();

    const usersRef = db.collection('users');
    const [emailMatch, phoneMatch] = await Promise.all([
      usersRef.where('email', '==', normalizedEmail).limit(1).get(),
      usersRef.where('phone', '==', normalizedPhone).limit(1).get(),
    ]);
    if (!emailMatch.empty || !phoneMatch.empty) {
      return res.status(409).json({ message: 'An account with this email or phone already exists.' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const profilePhotoUrl = `/uploads/${profilePhoto.filename}`;

    const userDoc = {
      role,
      full_name: full_name.trim(),
      email: normalizedEmail,
      phone: normalizedPhone,
      password_hash,
      profile_photo_url: profilePhotoUrl,
      emergency_contact_name: emergency_contact_name || null,
      emergency_contact_phone: emergency_contact_phone || null,
      license_number: license_number || null,
      license_photo_url: licensePhotoUrl,
      vehicle_make_model: vehicle_make_model || null,
      vehicle_plate_no: vehicle_plate_no || null,
      vehicle_photo_url: vehiclePhotoUrl,
      is_verified: role === 'driver' ? false : true,
      verification_status: role === 'driver' ? 'pending' : 'approved',
      rejection_reason: null,
      is_active: true,
      rating_avg: 5.0,
      reset_code: null,
      reset_code_expires: null,
      live_lat: null,
      live_lng: null,
      live_location_updated_at: null,
      location_sharing_enabled: false,
      fcm_token: null,
      created_at: admin.firestore.FieldValue.serverTimestamp(),
      updated_at: admin.firestore.FieldValue.serverTimestamp(),
    };

    const ref = await usersRef.add(userDoc);
    const user = { id: ref.id, ...userDoc };

    sendWelcomeEmail(normalizedEmail, full_name.trim(), role).catch(() => {});

    if (role === 'driver') {
      return res.status(201).json({
        message: 'Registration submitted. Your driver account is pending admin verification before you can accept rides.',
        user: publicUser(user),
      });
    }

    const token = signToken(user);
    res.status(201).json({ message: 'Registration successful.', token, user: publicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Registration failed.', error: err.message });
  }
};


exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const snap = await db.collection('users').where('email', '==', normalizedEmail).limit(1).get();

    if (snap.empty) {
      console.log(`[login] no account found for email: ${normalizedEmail}`);
      return res.status(401).json({ message: 'No account found with that email. Check for typos or register first.' });
    }
    const doc = snap.docs[0];
    const user = { id: doc.id, ...doc.data() };

    if (!user.is_active) {
      return res.status(403).json({ message: 'This account has been suspended. Contact support.' });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      console.log(`[login] password mismatch for user id: ${user.id}`);
      return res.status(401).json({ message: 'Incorrect password. Please try again, or use "Forgot password?" below.' });
    }

    if (user.role === 'driver' && user.verification_status !== 'approved') {
      return res.status(403).json({
        message: `Your driver account is ${user.verification_status}. You cannot log in until an admin approves it.`,
      });
    }

    const token = signToken(user);
    res.json({ message: 'Login successful.', token, user: publicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Login failed.', error: err.message });
  }
};


exports.me = async (req, res) => {
  const doc = await db.collection('users').doc(req.user.id).get();
  if (!doc.exists) return res.status(404).json({ message: 'User not found.' });
  res.json({ user: publicUser({ id: doc.id, ...doc.data() }) });
};


exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email is required.' });

    const normalizedEmail = email.trim().toLowerCase();
    const snap = await db.collection('users').where('email', '==', normalizedEmail).limit(1).get();

    const genericResponse = { message: 'If an account exists for that email, a reset code has been sent.' };
    if (snap.empty) return res.json(genericResponse);

    const userDoc = snap.docs[0];
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expires = new Date(Date.now() + 15 * 60 * 1000);

    await userDoc.ref.update({ reset_code: code, reset_code_expires: expires });

    console.log(`🔑 Password reset code for ${normalizedEmail}: ${code} (expires ${expires.toISOString()})`);

    if (process.env.NODE_ENV !== 'production') {
      return res.json({ ...genericResponse, dev_code: code });
    }
    res.json(genericResponse);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not process password reset request.', error: err.message });
  }
};


exports.resetPassword = async (req, res) => {
  try {
    const { email, code, new_password } = req.body;
    if (!email || !code || !new_password) {
      return res.status(400).json({ message: 'Email, code, and new password are all required.' });
    }
    if (new_password.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const snap = await db.collection('users').where('email', '==', normalizedEmail).limit(1).get();

    if (snap.empty) {
      return res.status(400).json({ message: 'Invalid or expired reset code. Please request a new one.' });
    }
    const userDoc = snap.docs[0];
    const user = userDoc.data();

    if (!user.reset_code || !user.reset_code_expires) {
      return res.status(400).json({ message: 'Invalid or expired reset code. Please request a new one.' });
    }
    if (user.reset_code !== String(code).trim()) {
      return res.status(400).json({ message: 'Incorrect reset code.' });
    }
    const expiresAt = user.reset_code_expires.toDate ? user.reset_code_expires.toDate() : new Date(user.reset_code_expires);
    if (expiresAt < new Date()) {
      return res.status(400).json({ message: 'This reset code has expired. Please request a new one.' });
    }

    const password_hash = await bcrypt.hash(new_password, 10);
    await userDoc.ref.update({ password_hash, reset_code: null, reset_code_expires: null });

    res.json({ message: 'Password reset successful. You can now log in with your new password.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not reset password.', error: err.message });
  }
};