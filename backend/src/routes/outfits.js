// Outfit URLs. Mounted at /api/outfits in app.js. All require login.

const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { photoUpload } = require('../middleware/upload');
const outfits = require('../controllers/outfitsController');

const router = express.Router();
router.use(requireAuth);

// "/compare" must come before "/:id", or Express would treat "compare" as an id
router.get('/compare', outfits.compareOutfits);                         // GET    /api/outfits/compare?ids=1,2,3
router.get('/', outfits.listOutfits);                                   // GET    /api/outfits?saved=true
router.get('/:id', outfits.getOutfit);                                  // GET    /api/outfits/3
router.post('/', photoUpload('outfits'), outfits.createOutfit);         // POST   /api/outfits
router.put('/:id', photoUpload('outfits'), outfits.updateOutfit);       // PUT    /api/outfits/3
router.patch('/:id/save', outfits.setSaved);                            // PATCH  /api/outfits/3/save
router.delete('/:id', outfits.deleteOutfit);                            // DELETE /api/outfits/3
router.post('/:id/wears', photoUpload('wears'), outfits.addWear);       // POST   /api/outfits/3/wears
router.delete('/:id/wears/:wearId', outfits.deleteWear);                // DELETE /api/outfits/3/wears/7

module.exports = router;
