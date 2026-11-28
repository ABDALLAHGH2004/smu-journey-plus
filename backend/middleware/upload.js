// middleware/upload.js
// Receives ONE photo sent in a form (multipart/form-data) and saves it in backend/uploads/.
// Usage in a route:   router.post('/', auth, upload.single('photo'), createItem);
// After it runs, req.file describes the saved file (or is undefined if no photo was sent),
// and the other form fields are in req.body as text.

const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const httpError = require('../utils/httpError');

const MAX_PHOTO_SIZE = 1024 * 1024; // 1 MB

// Where and under which name the file is saved.
const storage = multer.diskStorage({
  destination: path.join(__dirname, '..', 'uploads'),
  // Never trust the user's file name: we make our own unique one and keep the extension.
  // e.g. "1764286312345-a1b2c3d4.jpg"
  filename(req, file, callback) {
    const extension = path.extname(file.originalname).toLowerCase();
    const uniquePart = crypto.randomBytes(4).toString('hex');
    callback(null, `${Date.now()}-${uniquePart}${extension}`);
  },
});

// Accept images only (image/jpeg, image/png, image/webp...).
function fileFilter(req, file, callback) {
  if (file.mimetype.startsWith('image/')) {
    callback(null, true);
  } else {
    callback(httpError(400, 'Please choose an image file.'));
  }
}

const upload = multer({ storage, fileFilter, limits: { fileSize: MAX_PHOTO_SIZE } });

module.exports = upload;
