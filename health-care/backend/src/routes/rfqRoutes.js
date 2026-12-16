const express = require('express');
const router = express.Router();
const { createPublicRfq } = require('../controllers/rfqController');
const { publicRfqLimiter } = require('../middleware/enhancedRateLimiter');

// Public guest RFQ intake. Creates a new CRM lead only.
// There is intentionally no GET route: lead data is never exposed publicly.
router.post('/', publicRfqLimiter, createPublicRfq);

module.exports = router;
