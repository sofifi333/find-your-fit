// GET /api/categories: the list of clothing categories,
// so the frontend can fill a dropdown (Tops, Bottoms, Shoes, ...)

const express = require("express");
const { pool } = require("../config/db");

const router = express.Router();

router.get("/", async (req, res) => {
  const [rows] = await pool.query(
    "SELECT category_id, name FROM categories ORDER BY category_id",
  );
  res.json(rows);
});

module.exports = router;
