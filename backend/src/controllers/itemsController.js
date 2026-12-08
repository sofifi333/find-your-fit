// "My Wardrobe": the user's clothing items (Phase 1, part 2).
// List / search / sort them, view one, add one with a photo, edit, delete.
// Every query is limited to req.user.user_id, so users only ever see and
// change their own clothes.

const { pool } = require('../config/db');
const { publicPath, removeUpload } = require('../middleware/upload');
const { toId, optionalText } = require('../utils/parse');

const ITEM_FIELDS = `
  ci.item_id, ci.name, ci.color, ci.brand, ci.image_url, ci.created_at,
  c.category_id, c.name AS category`;

// Sort options match the "Sort By" menu on the closet page
const SORTS = {
  newest: 'ci.created_at DESC, ci.item_id DESC',
  oldest: 'ci.created_at ASC, ci.item_id ASC',
  az: 'ci.name ASC',
  za: 'ci.name DESC',
};

async function findItem(userId, itemId) {
  const [rows] = await pool.query(
    `SELECT ${ITEM_FIELDS}
     FROM clothing_items ci JOIN categories c ON c.category_id = ci.category_id
     WHERE ci.item_id = ? AND ci.user_id = ?`,
    [itemId, userId]
  );
  return rows[0] || null;
}

async function categoryExists(categoryId) {
  const [rows] = await pool.query('SELECT 1 FROM categories WHERE category_id = ?', [categoryId]);
  return rows.length > 0;
}

// Checks name/color/brand lengths. Returns an error message or null.
function checkLengths({ name, color, brand }) {
  if (name !== undefined && name !== null && name.length > 100) return 'name must be 100 characters or less';
  if (color && color.length > 30) return 'color must be 30 characters or less';
  if (brand && brand.length > 50) return 'brand must be 50 characters or less';
  return null;
}

// GET /api/items?category_id=1&sort=newest&search=jeans
async function listItems(req, res) {
  let sql = `
    SELECT ${ITEM_FIELDS}
    FROM clothing_items ci
    JOIN categories c ON c.category_id = ci.category_id
    WHERE ci.user_id = ?`;
  const params = [req.user.user_id];

  const categoryId = toId(req.query.category_id);
  if (categoryId) {
    sql += ' AND ci.category_id = ?';
    params.push(categoryId);
  }

  const search = String(req.query.search || '').trim();
  if (search) {
    // Matches the name, color or brand. The ? placeholders are filled in
    // safely by mysql2, which protects against SQL injection.
    sql += ' AND (ci.name LIKE ? OR ci.color LIKE ? OR ci.brand LIKE ?)';
    const like = `%${search}%`;
    params.push(like, like, like);
  }

  sql += ` ORDER BY ${SORTS[req.query.sort] || SORTS.newest}`;

  const [rows] = await pool.query(sql, params);
  res.json(rows);
}

// GET /api/items/:id
async function getItem(req, res) {
  const item = await findItem(req.user.user_id, toId(req.params.id));
  if (!item) return res.status(404).json({ error: 'Item not found' });
  res.json(item);
}

// POST /api/items   (form with: photo, category_id, name, color, brand)
async function createItem(req, res) {
  if (!req.file) return res.status(400).json({ error: 'A photo is required (form field "photo")' });

  const imageUrl = publicPath('items', req.file.filename);
  // If anything is wrong, delete the photo we just saved so it doesn't sit there unused
  const fail = async (status, message) => {
    await removeUpload(imageUrl);
    return res.status(status).json({ error: message });
  };

  const categoryId = toId(req.body.category_id);
  const name = optionalText(req.body.name);
  const color = optionalText(req.body.color) ?? null;
  const brand = optionalText(req.body.brand) ?? null;

  if (!categoryId) return fail(400, 'category_id is required');
  if (!name) return fail(400, 'name is required');
  const lengthError = checkLengths({ name, color, brand });
  if (lengthError) return fail(400, lengthError);
  if (!(await categoryExists(categoryId))) return fail(400, 'Unknown category_id');

  try {
    const [result] = await pool.query(
      `INSERT INTO clothing_items (user_id, category_id, name, color, brand, image_url)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.user.user_id, categoryId, name, color, brand, imageUrl]
    );
    res.status(201).json(await findItem(req.user.user_id, result.insertId));
  } catch (err) {
    await removeUpload(imageUrl);
    throw err;
  }
}

// PUT /api/items/:id   (form or JSON; send only the fields you want to change,
// plus an optional new "photo" to replace the old one)
async function updateItem(req, res) {
  const newImage = req.file ? publicPath('items', req.file.filename) : null;
  const fail = async (status, message) => {
    if (newImage) await removeUpload(newImage);
    return res.status(status).json({ error: message });
  };

  const existing = await findItem(req.user.user_id, toId(req.params.id));
  if (!existing) return fail(404, 'Item not found');

  const body = req.body || {};
  const changes = {};

  if (body.name !== undefined) {
    const name = optionalText(body.name);
    if (!name) return fail(400, 'name cannot be empty');
    changes.name = name;
  }
  if (body.color !== undefined) changes.color = optionalText(body.color);
  if (body.brand !== undefined) changes.brand = optionalText(body.brand);
  if (body.category_id !== undefined) {
    const categoryId = toId(body.category_id);
    if (!categoryId || !(await categoryExists(categoryId))) return fail(400, 'Unknown category_id');
    changes.category_id = categoryId;
  }
  if (newImage) changes.image_url = newImage;

  const lengthError = checkLengths(changes);
  if (lengthError) return fail(400, lengthError);

  if (Object.keys(changes).length === 0) {
    return res.status(400).json({ error: 'Nothing to update' });
  }

  // Build "SET name = ?, color = ?" from only the fields that changed
  const columns = Object.keys(changes).map((col) => `${col} = ?`).join(', ');
  try {
    await pool.query(
      `UPDATE clothing_items SET ${columns} WHERE item_id = ? AND user_id = ?`,
      [...Object.values(changes), existing.item_id, req.user.user_id]
    );
  } catch (err) {
    if (newImage) await removeUpload(newImage);
    throw err;
  }

  // The old photo is only deleted after the database update worked
  if (newImage) await removeUpload(existing.image_url);
  res.json(await findItem(req.user.user_id, existing.item_id));
}

// DELETE /api/items/:id
// Deletes an item and its photo. ON DELETE CASCADE in schema.sql also
// removes it from any outfits it was in.
async function deleteItem(req, res) {
  const item = await findItem(req.user.user_id, toId(req.params.id));
  if (!item) return res.status(404).json({ error: 'Item not found' });

  await pool.query('DELETE FROM clothing_items WHERE item_id = ? AND user_id = ?', [item.item_id, req.user.user_id]);
  await removeUpload(item.image_url);
  res.status(204).end();
}

module.exports = { listItems, getItem, createItem, updateItem, deleteItem };
