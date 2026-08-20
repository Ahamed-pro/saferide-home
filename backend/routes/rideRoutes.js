const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const ride = require('../controllers/rideController');

router.post('/estimate', requireAuth, ride.estimateFare);
router.get('/nearby-drivers', requireAuth, ride.nearbyDrivers);

router.post('/', requireAuth, requireRole('customer'), ride.createRide);
router.get('/mine', requireAuth, requireRole('customer'), ride.myRides);

router.get('/available', requireAuth, requireRole('driver'), ride.availableRides);
router.get('/driver/mine', requireAuth, requireRole('driver'), ride.driverRides);
router.patch('/:id/accept', requireAuth, requireRole('driver'), ride.acceptRide);

router.patch('/:id/status', requireAuth, ride.updateStatus);
router.post('/:id/sos', requireAuth, ride.triggerSOS);

router.get('/:id/driver-location', requireAuth, requireRole('customer'), ride.getDriverLocation);

module.exports = router;
