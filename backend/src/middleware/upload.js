// Handles photo uploads using the "multer" package.
//
// multer reads the photo out of the request, saves it to disk,
// and puts information about the saved file on req.file.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

// Where photos go. Defaults to backend/uploads.
const UPLOAD_ROOT = path.resolve(__dirname, '..', '..', process.env.UPLOAD_DIR || 'uploads');
const MAX_MB = Number(process.env.MAX_UPLOAD_MB) || 10;

// Only these image types are accepted. The extension we save with comes
// from this list, never from the user's filename, so nobody can upload
// something like "evil.html" or "script.js".
const ALLOWED_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/heic': '.heic',
  'image/heif': '.heif',
};

// Builds an upload handler that saves into a subfolder, e.g. "items" or "wears".
function photoUpload(subfolder) {
  const dir = path.join(UPLOAD_ROOT, subfolder);
  fs.mkdirSync(dir, { recursive: true }); // create the folder if it doesn't exist

  const storage = multer.diskStorage({
    destination: dir,
    // Random filename so users can't overwrite each other's photos
    filename: (req, file, cb) => {
      cb(null, crypto.randomUUID() + ALLOWED_TYPES[file.mimetype]);
    },
  });

  return multer({
    storage,
    limits: { fileSize: MAX_MB * 1024 * 1024, files: 1 },
    fileFilter: (req, file, cb) => {
      if (ALLOWED_TYPES[file.mimetype]) {
        cb(null, true);
      } else {
        const err = new Error('Only JPEG, PNG, WebP or HEIC images are allowed');
        err.status = 400;
        cb(err);
      }
    },
  }).single('photo'); // the form field holding the file must be named "photo"
}

// Turns a saved file into the URL path we store in the database,
// e.g. "/uploads/items/3f2a....jpg"
function publicPath(subfolder, filename) {
  return `/uploads/${subfolder}/${filename}`;
}

// Deletes an uploaded file (used if saving to the database fails,
// or when an item is deleted). Missing files are ignored.
async function removeUpload(urlPath) {
  if (!urlPath || !urlPath.startsWith('/uploads/')) return;
  const filePath = path.join(UPLOAD_ROOT, urlPath.replace('/uploads/', ''));
  // Safety check: never delete anything outside the uploads folder
  if (!filePath.startsWith(UPLOAD_ROOT + path.sep)) return;
  await fs.promises.unlink(filePath).catch(() => {});
}

module.exports = { photoUpload, publicPath, removeUpload, UPLOAD_ROOT, MAX_MB };
