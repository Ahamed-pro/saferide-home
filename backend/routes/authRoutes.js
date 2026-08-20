const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { requireAuth } = require('../middleware/auth');
const auth = require('../controllers/authController');

const registerUpload = upload.fields([
  { name: 'profile_photo', maxCount: 1 },
  { name: 'license_photo', maxCount: 1 },
  { name: 'vehicle_photo', maxCount: 1 },
]);

router.post('/register', registerUpload, auth.register);
router.post('/login', auth.login);
router.get('/me', requireAuth, auth.me);

router.post('/forgot-password', auth.forgotPassword);
router.post('/reset-password', auth.resetPassword);

module.exports = router;
