// "My Wardrobe" URLs. Mounted at /api/items in app.js. All require login.

const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { photoUpload } = require('../middleware/upload');
const items = require('../controllers/itemsController');

const router = express.Router();
router.use(requireAuth);

router.get('/', items.listItems);                              // GET    /api/items?sort=az&search=jeans&category_id=1
router.get('/:id', items.getItem);                             // GET    /api/items/5
router.post('/', photoUpload('items'), items.createItem);      // POST   /api/items        (with a photo)
router.put('/:id', photoUpload('items'), items.updateItem);    // PUT    /api/items/5      (photo optional)
router.delete('/:id', items.deleteItem);                       // DELETE /api/items/5

module.exports = router;
