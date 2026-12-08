// Profile URLs (eye/hair/skin color, gender, makeup). Mounted at /api/profile.

const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { getProfile, updateProfile } = require('../controllers/colorTheoryController');

const router = express.Router();
router.use(requireAuth);

router.get('/', getProfile);       // GET /api/profile
router.put('/', updateProfile);    // PUT /api/profile

module.exports = router;
