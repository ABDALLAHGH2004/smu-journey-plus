// middleware/upload.js
// Receives ONE file sent in a form (multipart/form-data) and saves it in backend/uploads/.
// Two ready-made uploaders:
//   uploadPhoto - Lost & Found photos: images only
//   uploadProof - absence proofs: an image or a PDF
// Usage in a route:   router.post('/', auth, uploadPhoto.single('photo'), createItem);
// After it runs, req.file describes the saved file (undefined if none was sent),
// and the other form fields are in req.body as text.

const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const httpError = require('../utils/httpError');
const { MAX_UPLOAD_SIZE } = require('../config/rules');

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

// Builds an uploader that accepts only some file types.
//   isAllowed(mimetype) -> true / false      message: the error when it's refused
function makeUploader(isAllowed, message) {
  return multer({
    storage,
    limits: { fileSize: MAX_UPLOAD_SIZE }, // bigger -> MulterError LIMIT_FILE_SIZE (see errorHandler)
    fileFilter(req, file, callback) {
      if (isAllowed(file.mimetype)) callback(null, true);
      else callback(httpError(400, message));
    },
  });
}

// image/jpeg, image/png, image/webp...
const uploadPhoto = makeUploader((type) => type.startsWith('image/'), 'Please choose an image file.');

// an image or a PDF
const uploadProof = makeUploader(
  (type) => type.startsWith('image/') || type === 'application/pdf',
  'The proof must be an image or a PDF.'
);

module.exports = { uploadPhoto, uploadProof };
