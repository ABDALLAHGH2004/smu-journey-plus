// middleware/upload.js
// Receives ONE file sent in a form (multipart/form-data) and saves it on the disk.
// Two ready-made uploaders:
//   uploadPhoto - Lost & Found photos: images only        -> uploads/ (public)
//   uploadProof - absence proofs: an image or a PDF       -> proofs/  (private)
// Usage in a route:   router.post('/', auth, uploadPhoto.single('photo'), createItem);
// After it runs, req.file describes the saved file (undefined if none was sent),
// and the other form fields are in req.body as text.

const crypto = require('crypto');
const multer = require('multer');
const httpError = require('../utils/httpError');
const { UPLOADS_FOLDER, PROOFS_FOLDER } = require('../utils/files');
const { MAX_UPLOAD_SIZE, IMAGE_TYPES, PROOF_TYPES } = require('../config/rules');

// Builds an uploader.
//   folder  - where the files are saved      types - the accepted types (config/rules.js)
//   message - the error when the type is refused
function makeUploader(folder, types, message) {
  return multer({
    storage: multer.diskStorage({
      destination: folder,
      // Our own unique name, e.g. "1764286312345-a1b2c3d4.jpg"
      filename(req, file, callback) {
        const uniquePart = crypto.randomBytes(4).toString('hex');
        callback(null, `${Date.now()}-${uniquePart}${types[file.mimetype]}`);
      },
    }),
    limits: { fileSize: MAX_UPLOAD_SIZE }, // bigger -> MulterError LIMIT_FILE_SIZE (see errorHandler)
    fileFilter(req, file, callback) {
      if (types[file.mimetype]) callback(null, true);
      else callback(httpError(400, message));
    },
  });
}

const uploadPhoto = makeUploader(UPLOADS_FOLDER, IMAGE_TYPES, 'Please choose an image (JPG, PNG, WebP or GIF).');
const uploadProof = makeUploader(PROOFS_FOLDER, PROOF_TYPES, 'The proof must be an image (JPG, PNG, WebP, GIF) or a PDF.');

module.exports = { uploadPhoto, uploadProof };
