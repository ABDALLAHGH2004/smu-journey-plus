// utils/httpError.js
// Creates an Error that carries an HTTP status, so a controller (or a helper it calls)
// can stop with one line:   throw httpError(404, 'Item not found.');
// middleware/errorHandler.js then answers  res.status(404).json({ message: 'Item not found.' })

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

module.exports = httpError;
