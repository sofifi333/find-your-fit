// GET /api/stats: the three numbers on the dashboard
// ("Clothing Items", "Created Outfits", "Saved Looks")

const express = require("express");
const { requireAuth } = require("../middleware/auth");
const { pool } = require("../config/db");

const router = express.Router();

router.get("/", requireAuth, async (req, res) => {
  const userId = req.user.user_id;
  const [[row]] = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM clothing_items WHERE user_id = ?)                  AS clothing_items,
       (SELECT COUNT(*) FROM outfits WHERE user_id = ?)                         AS outfits,
       (SELECT COUNT(*) FROM outfits WHERE user_id = ? AND is_saved = TRUE)     AS saved_looks`,
    [userId, userId, userId],
  );
  res.json(row);
});

module.exports = router;
