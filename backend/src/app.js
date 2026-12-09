// Sets up the Express app: middleware, routes and error handling
// server.js is what actually starts it

const fs = require("fs");
const path = require("path");
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const { UPLOAD_ROOT, MAX_MB } = require("./middleware/upload");

const app = express();

// Allow the frontend to call this API from a different port/address
// (for example when opening the pages with VS Code Live Server)
app.use(cors());
// Read JSON request bodies, and plain HTML form submissions (no photo).
// Forms WITH a photo are read by multer in middleware/upload.js instead.
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: false, limit: "100kb" }));

// Serve uploaded photos, e.g. GET /uploads/items/abc.jpg
// "nosniff" stops browsers from treating a file as anything other than its type.
const noSniff = {
  setHeaders: (res) => res.set("X-Content-Type-Options", "nosniff"),
};
app.use("/uploads", express.static(UPLOAD_ROOT, noSniff));

// Stock photos for color theory suggestions: backend/public/stock/...
app.use(
  "/stock",
  express.static(path.join(__dirname, "..", "public", "stock"), noSniff),
);

// Sample clothing pictures used by the demo accounts in seed.sql: backend/public/samples/...
app.use(
  "/samples",
  express.static(path.join(__dirname, "..", "public", "samples"), noSniff),
);

// Quick way to check the server is running: GET /api/health
app.get("/api/health", (req, res) => res.json({ ok: true }));

// API routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/profile", require("./routes/profile"));
app.use("/api/categories", require("./routes/categories"));
app.use("/api/items", require("./routes/items"));
app.use("/api/outfits", require("./routes/outfits"));
app.use("/api/stats", require("./routes/stats"));
app.use("/api/color-theory", require("./routes/colorTheory"));

// Anything else under /api is a 404
app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }));

// Also serve the frontend pages, so the whole site runs from one address:
// http://localhost:3000/login.html, /closet.html, ...
const FRONTEND_DIR = path.join(__dirname, "..", "..", "frontend");
if (fs.existsSync(FRONTEND_DIR)) app.use(express.static(FRONTEND_DIR));

// Error handler: catches errors from any route
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? `Photo is too large (max ${MAX_MB} MB)`
        : err.code === "LIMIT_UNEXPECTED_FILE"
          ? 'Send one photo in a form field named "photo"'
          : err.message;
    return res.status(400).json({ error: message });
  }
  if (err.type === "entity.parse.failed")
    return res.status(400).json({ error: "Request body is not valid JSON" });
  if (err.status && err.status < 500)
    return res.status(err.status).json({ error: err.message });

  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server" });
});

module.exports = app;
