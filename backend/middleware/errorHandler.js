// middleware/errorHandler.js
// The last middleware of server.js. Every error thrown in a route ends up here,
// so the browser always receives the same JSON shape:  { message: '...' }
// (Express 5 sends errors thrown in async controllers here automatically.)

const fs = require('fs');
const { MAX_UPLOAD_MB } = require('../config/rules');

// Unknown /api route -> 404 instead of Express's default HTML page.
function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// Express knows this is an error handler because it has 4 parameters (err first).
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // 0. multer saves the photo or the proof BEFORE the checks. The request is refused: delete the
  //    file, otherwise the folder fills up with files that belong to nothing.
  if (req.file) fs.unlink(req.file.path, () => {});

  // 1. Mongoose validation failed (required field missing, bad email...) -> 400
  //    err.errors holds one error per field: we send the first message.
  if (err.name === 'ValidationError') {
    const firstError = Object.values(err.errors)[0];
    return res.status(400).json({ message: firstError.message });
  }

  // 2. Unique index broken (e.g. same email twice) -> 409 Conflict
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'value';
    return res.status(409).json({ message: `This ${field} is already used.` });
  }

  // 3. Malformed id in the URL (e.g. /api/rooms/123) -> 400
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid ${err.path}.` });
  }

  // 4. Invalid JSON body sent by the client -> 400
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'The request body is not valid JSON.' });
  }

  // 5. Upload errors from multer (middleware/upload.js)
  if (err.name === 'MulterError') {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? `The file is too big (max ${MAX_UPLOAD_MB} MB).`
        : `Upload error: ${err.message}`;
    return res.status(400).json({ message });
  }

  // 6. Errors we threw on purpose with a status: throw httpError(404, "Item not found.")
  if (err.status) {
    return res.status(err.status).json({ message: err.message });
  }

  // 7. Anything else is a bug on our side: log it, send a generic message.
  console.error('💥 Server error:', err);
  res.status(500).json({ message: 'Something went wrong on the server.' });
}

module.exports = { notFound, errorHandler };
