// utils/files.js
// Deletes an uploaded file from backend/uploads/ (when a photo is replaced or its post deleted),
// so the folder doesn't fill up with photos nobody uses any more.

const fs = require('fs');
const path = require('path');

const UPLOADS_FOLDER = path.join(__dirname, '..', 'uploads');

// photoUrl: '/uploads/1764...jpg'. path.basename keeps only the file name, so a strange
// value like '/uploads/../server.js' can never delete a file outside the uploads folder.
function removeUpload(photoUrl) {
  if (!photoUrl) return;
  const filePath = path.join(UPLOADS_FOLDER, path.basename(photoUrl));
  // fs.unlink deletes the file. If it's already gone, we just ignore the error.
  fs.unlink(filePath, () => {});
}

module.exports = { removeUpload };
