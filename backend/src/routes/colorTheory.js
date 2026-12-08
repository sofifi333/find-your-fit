// Color theory URLs. Mounted at /api/color-theory in app.js.

const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { getOptions, getSuggestions } = require('../controllers/colorTheoryController');

const router = express.Router();

router.get('/options', getOptions);              // GET /api/color-theory/options  (no login needed)
router.get('/', requireAuth, getSuggestions);    // GET /api/color-theory

module.exports = router;
