const express = require('express');
const router = express.Router();
const optionalAuth = require('../middleware/optionalAuth');
const contact = require('../controllers/contactController');


router.post('/', optionalAuth, contact.sendMessage);

module.exports = router;
