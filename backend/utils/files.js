// utils/files.js
// The two folders where uploaded files are kept, and how to delete a file from them.
//   uploads/  PUBLIC:  Lost & Found photos, served at /uploads/... (see server.js)
//   proofs/   PRIVATE: absence proofs (medical certificates...). No URL leads to this folder:
//             the only way to read a proof is GET /api/justifications/:id/proof, which checks
//             WHO is asking (see justificationController.js).

const fs = require('fs');
const path = require('path');

const UPLOADS_FOLDER = path.join(__dirname, '..', 'uploads');
const PROOFS_FOLDER = path.join(__dirname, '..', 'proofs');

// path.basename keeps only the file name, so a strange value like '../server.js' can never
// point to a file outside the folder.
function removeFile(folder, name) {
  if (!name) return;
  // fs.unlink deletes the file. If it's already gone, we just ignore the error.
  fs.unlink(path.join(folder, path.basename(name)), () => {});
}

// photoUrl: '/uploads/1764...jpg'  (a photo is replaced, or its post is deleted)
const removeUpload = (photoUrl) => removeFile(UPLOADS_FOLDER, photoUrl);

// proofFile: '1764...pdf'
const removeProof = (proofFile) => removeFile(PROOFS_FOLDER, proofFile);

// The full path of a proof on the disk, to send it with res.sendFile().
const proofPath = (proofFile) => path.join(PROOFS_FOLDER, path.basename(proofFile));

module.exports = { UPLOADS_FOLDER, PROOFS_FOLDER, removeUpload, removeProof, proofPath };
