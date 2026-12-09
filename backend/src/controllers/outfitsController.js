// Outfits (Phase 1 part 3 + 4, Phase 2 compare).
//
// An outfit is a set of the user's clothing items, shown either on a
// standard figure or stacked ("display_mode"), with an optional photo of
// the user wearing it. Outfits can be compared side by side (2 to 4 at a
// time) and marked as "saved looks". Each time an outfit is worn, a "wear"
// can be logged with an optional photo.

const { pool } = require("../config/db");
const { publicPath, removeUpload } = require("../middleware/upload");
const {
  toId,
  toIdList,
  toBool,
  optionalText,
  isValidDate,
} = require("../utils/parse");

const DISPLAY_MODES = ["figure", "stack"];
const MAX_ITEMS_PER_OUTFIT = 20;
const COMPARE_MIN = 2;
const COMPARE_MAX = 4;

// ---------------------------------------------------------------------
// Helpers:
// Loads outfits with their items attached, e.g.
// { outfit_id, name, display_mode, photo_url, is_saved, items: [ {...}, ... ] }
// Only outfits belonging to userId are ever returned.

async function loadOutfits(userId, { ids = null, savedOnly = false } = {}) {
  let sql = `
    SELECT outfit_id, name, display_mode, photo_url, is_saved, created_at
    FROM outfits WHERE user_id = ?`;
  const params = [userId];
  if (ids) {
    if (ids.length === 0) return [];
    sql += " AND outfit_id IN (?)"; // mysql2 expands an array into (1, 2, 3)
    params.push(ids);
  }
  if (savedOnly) sql += " AND is_saved = TRUE";
  sql += " ORDER BY created_at DESC, outfit_id DESC";

  const [outfits] = await pool.query(sql, params);
  if (outfits.length === 0) return [];

  // Second query: every item in those outfits, in layer order
  const [itemRows] = await pool.query(
    `SELECT oi.outfit_id, oi.layer,
            ci.item_id, ci.name, ci.color, ci.brand, ci.image_url,
            c.category_id, c.name AS category
     FROM outfit_items oi
     JOIN clothing_items ci ON ci.item_id = oi.item_id
     JOIN categories c ON c.category_id = ci.category_id
     WHERE oi.outfit_id IN (?)
     ORDER BY oi.layer, ci.item_id`,
    [outfits.map((o) => o.outfit_id)],
  );

  return outfits.map((o) => ({
    ...o,
    is_saved: Boolean(o.is_saved), // MySQL returns 0/1
    items: itemRows
      .filter((row) => row.outfit_id === o.outfit_id)
      .map(({ outfit_id, ...item }) => item),
  }));
}

async function loadOutfit(userId, outfitId) {
  if (!outfitId) return null;
  const [outfit] = await loadOutfits(userId, { ids: [outfitId] });
  if (!outfit) return null;

  const [wears] = await pool.query(
    `SELECT wear_id, worn_on, photo_url, notes
     FROM outfit_wears WHERE outfit_id = ? ORDER BY worn_on DESC, wear_id DESC`,
    [outfitId],
  );
  return { ...outfit, wears };
}

// Checks every item id belongs to the user. Returns an error message or null.
async function checkItemsOwned(userId, itemIds) {
  if (itemIds.length === 0) return null;
  const [rows] = await pool.query(
    "SELECT item_id FROM clothing_items WHERE user_id = ? AND item_id IN (?)",
    [userId, itemIds],
  );
  if (rows.length !== itemIds.length)
    return "One or more items were not found in your wardrobe";
  return null;
}

// Validates the item_ids field. Returns { itemIds } or { error }.
function readItemIds(value, { required }) {
  const itemIds = toIdList(value);
  if (itemIds === null)
    return { error: "item_ids must be a list of item ids, e.g. [1, 2, 3]" };
  if (required && itemIds.length === 0)
    return { error: "Pick at least one clothing item (item_ids)" };
  if (itemIds.length > MAX_ITEMS_PER_OUTFIT)
    return {
      error: `An outfit can have at most ${MAX_ITEMS_PER_OUTFIT} items`,
    };
  return { itemIds };
}

// Replaces the items in an outfit. The order of itemIds becomes the layer order.
async function setOutfitItems(conn, outfitId, itemIds) {
  await conn.query("DELETE FROM outfit_items WHERE outfit_id = ?", [outfitId]);
  if (itemIds.length > 0) {
    const rows = itemIds.map((itemId, layer) => [outfitId, itemId, layer]);
    await conn.query(
      "INSERT INTO outfit_items (outfit_id, item_id, layer) VALUES ?",
      [rows],
    );
  }
}

// ---------------------------------------------------------------------
// Routes

// GET /api/outfits?saved=true
async function listOutfits(req, res) {
  const savedOnly = toBool(req.query.saved) === true;
  res.json(await loadOutfits(req.user.user_id, { savedOnly }));
}

// GET /api/outfits/:id   (includes "wears": the times it was worn)
async function getOutfit(req, res) {
  const outfit = await loadOutfit(req.user.user_id, toId(req.params.id));
  if (!outfit) return res.status(404).json({ error: "Outfit not found" });
  res.json(outfit);
}

// GET /api/outfits/compare?ids=1,2,3,4
// Returns 2 to 4 outfits, in the order asked for, to show side by side.
async function compareOutfits(req, res) {
  const ids = toIdList(req.query.ids);
  if (!ids || ids.length < COMPARE_MIN || ids.length > COMPARE_MAX) {
    return res
      .status(400)
      .json({
        error: `Choose ${COMPARE_MIN} to ${COMPARE_MAX} different outfits to compare (ids=1,2)`,
      });
  }
  const outfits = await loadOutfits(req.user.user_id, { ids });
  if (outfits.length !== ids.length)
    return res
      .status(404)
      .json({ error: "One or more outfits were not found" });

  const byId = new Map(outfits.map((o) => [o.outfit_id, o]));
  res.json(ids.map((id) => byId.get(id)));
}

// POST /api/outfits   (form or JSON: name, item_ids, display_mode, optional "photo")
async function createOutfit(req, res) {
  const photoUrl = req.file ? publicPath("outfits", req.file.filename) : null;
  const fail = async (status, message) => {
    if (photoUrl) await removeUpload(photoUrl);
    return res.status(status).json({ error: message });
  };

  const body = req.body || {};
  const name = optionalText(body.name);
  const displayMode = optionalText(body.display_mode) || "stack";
  const { itemIds, error } = readItemIds(body.item_ids, { required: true });

  if (!name) return fail(400, "name is required");
  if (name.length > 100)
    return fail(400, "name must be 100 characters or less");
  if (!DISPLAY_MODES.includes(displayMode))
    return fail(400, 'display_mode must be "figure" or "stack"');
  if (error) return fail(400, error);
  const ownershipError = await checkItemsOwned(req.user.user_id, itemIds);
  if (ownershipError) return fail(400, ownershipError);

  // A transaction: the outfit and its items are saved together, or not at all
  const conn = await pool.getConnection();
  let outfitId;
  try {
    await conn.beginTransaction();
    const [result] = await conn.query(
      "INSERT INTO outfits (user_id, name, display_mode, photo_url) VALUES (?, ?, ?, ?)",
      [req.user.user_id, name, displayMode, photoUrl],
    );
    outfitId = result.insertId;
    await setOutfitItems(conn, outfitId, itemIds);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    if (photoUrl) await removeUpload(photoUrl);
    throw err;
  } finally {
    conn.release();
  }

  res.status(201).json(await loadOutfit(req.user.user_id, outfitId));
}

// PUT /api/outfits/:id   (send only what changes: name, display_mode,
// item_ids (replaces the whole list), a new "photo", or remove_photo=true)
async function updateOutfit(req, res) {
  const newPhoto = req.file ? publicPath("outfits", req.file.filename) : null;
  const fail = async (status, message) => {
    if (newPhoto) await removeUpload(newPhoto);
    return res.status(status).json({ error: message });
  };

  const existing = await loadOutfit(req.user.user_id, toId(req.params.id));
  if (!existing) return fail(404, "Outfit not found");

  const body = req.body || {};
  const changes = {};

  if (body.name !== undefined) {
    const name = optionalText(body.name);
    if (!name) return fail(400, "name cannot be empty");
    if (name.length > 100)
      return fail(400, "name must be 100 characters or less");
    changes.name = name;
  }
  if (body.display_mode !== undefined) {
    if (!DISPLAY_MODES.includes(body.display_mode))
      return fail(400, 'display_mode must be "figure" or "stack"');
    changes.display_mode = body.display_mode;
  }

  const removePhoto = toBool(body.remove_photo) === true;
  if (newPhoto) changes.photo_url = newPhoto;
  else if (removePhoto) changes.photo_url = null;

  let itemIds = null;
  if (body.item_ids !== undefined) {
    const parsed = readItemIds(body.item_ids, { required: true });
    if (parsed.error) return fail(400, parsed.error);
    const ownershipError = await checkItemsOwned(
      req.user.user_id,
      parsed.itemIds,
    );
    if (ownershipError) return fail(400, ownershipError);
    itemIds = parsed.itemIds;
  }

  if (Object.keys(changes).length === 0 && !itemIds)
    return fail(400, "Nothing to update");

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    if (Object.keys(changes).length > 0) {
      const columns = Object.keys(changes)
        .map((col) => `${col} = ?`)
        .join(", ");
      await conn.query(
        `UPDATE outfits SET ${columns} WHERE outfit_id = ? AND user_id = ?`,
        [...Object.values(changes), existing.outfit_id, req.user.user_id],
      );
    }
    if (itemIds) await setOutfitItems(conn, existing.outfit_id, itemIds);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    if (newPhoto) await removeUpload(newPhoto);
    throw err;
  } finally {
    conn.release();
  }

  // Delete the old photo only after the update succeeded
  if ((newPhoto || removePhoto) && existing.photo_url)
    await removeUpload(existing.photo_url);
  res.json(await loadOutfit(req.user.user_id, existing.outfit_id));
}

// PATCH /api/outfits/:id/save   { "saved": true }  → adds to / removes from Saved Looks
async function setSaved(req, res) {
  const saved = toBool(req.body?.saved);
  if (saved === undefined)
    return res.status(400).json({ error: "saved must be true or false" });

  const [result] = await pool.query(
    "UPDATE outfits SET is_saved = ? WHERE outfit_id = ? AND user_id = ?",
    [saved, toId(req.params.id), req.user.user_id],
  );
  if (result.affectedRows === 0)
    return res.status(404).json({ error: "Outfit not found" });
  res.json(await loadOutfit(req.user.user_id, toId(req.params.id)));
}

// DELETE /api/outfits/:id   (also deletes its photo and wear photos)
async function deleteOutfit(req, res) {
  const outfit = await loadOutfit(req.user.user_id, toId(req.params.id));
  if (!outfit) return res.status(404).json({ error: "Outfit not found" });

  await pool.query("DELETE FROM outfits WHERE outfit_id = ? AND user_id = ?", [
    outfit.outfit_id,
    req.user.user_id,
  ]);
  await removeUpload(outfit.photo_url);
  for (const wear of outfit.wears) await removeUpload(wear.photo_url);
  res.status(204).end();
}

// POST /api/outfits/:id/wears   (form or JSON: worn_on "YYYY-MM-DD", notes, optional "photo")
async function addWear(req, res) {
  const photoUrl = req.file ? publicPath("wears", req.file.filename) : null;
  const fail = async (status, message) => {
    if (photoUrl) await removeUpload(photoUrl);
    return res.status(status).json({ error: message });
  };

  const outfitId = toId(req.params.id);
  const [owned] = await pool.query(
    "SELECT 1 FROM outfits WHERE outfit_id = ? AND user_id = ?",
    [outfitId, req.user.user_id],
  );
  if (owned.length === 0) return fail(404, "Outfit not found");

  const body = req.body || {};
  // Default: today's date on the server ("en-CA" formats dates as YYYY-MM-DD)
  const wornOn =
    optionalText(body.worn_on) || new Date().toLocaleDateString("en-CA");
  const notes = optionalText(body.notes) ?? null;
  if (!isValidDate(wornOn))
    return fail(400, "worn_on must be a date like 2026-12-04");
  if (notes && notes.length > 255)
    return fail(400, "notes must be 255 characters or less");

  try {
    const [result] = await pool.query(
      "INSERT INTO outfit_wears (outfit_id, worn_on, photo_url, notes) VALUES (?, ?, ?, ?)",
      [outfitId, wornOn, photoUrl, notes],
    );
    const [rows] = await pool.query(
      "SELECT wear_id, worn_on, photo_url, notes FROM outfit_wears WHERE wear_id = ?",
      [result.insertId],
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    if (photoUrl) await removeUpload(photoUrl);
    throw err;
  }
}

// DELETE /api/outfits/:id/wears/:wearId
async function deleteWear(req, res) {
  const [rows] = await pool.query(
    `SELECT w.wear_id, w.photo_url FROM outfit_wears w
     JOIN outfits o ON o.outfit_id = w.outfit_id
     WHERE w.wear_id = ? AND w.outfit_id = ? AND o.user_id = ?`,
    [toId(req.params.wearId), toId(req.params.id), req.user.user_id],
  );
  if (rows.length === 0)
    return res.status(404).json({ error: "Wear not found" });

  await pool.query("DELETE FROM outfit_wears WHERE wear_id = ?", [
    rows[0].wear_id,
  ]);
  await removeUpload(rows[0].photo_url);
  res.status(204).end();
}

module.exports = {
  listOutfits,
  getOutfit,
  compareOutfits,
  createOutfit,
  updateOutfit,
  setSaved,
  deleteOutfit,
  addWear,
  deleteWear,
};
