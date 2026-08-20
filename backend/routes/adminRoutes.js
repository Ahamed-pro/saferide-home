const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const admin = require('../controllers/adminController');

router.use(requireAuth, requireRole('admin'));

router.get('/stats', admin.stats);

router.get('/pricing', admin.getPricing);
router.put('/pricing', admin.updatePricing);

router.get('/users', admin.listUsers);
router.patch('/users/:id/suspend', admin.setUserActive);

router.get('/drivers/pending', admin.pendingDrivers);
router.patch('/drivers/:id/verify', admin.verifyDriver);

router.get('/rides', admin.allRides);

router.get('/sos', admin.activeSOS);
router.patch('/sos/:id/resolve', admin.resolveSOS);

router.get('/contact-messages', admin.listContactMessages);
router.patch('/contact-messages/:id', admin.updateContactMessage);

module.exports = router;
