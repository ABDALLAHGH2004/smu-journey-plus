// routes/justificationRoutes.js  -> /api/justifications  (Module 3 – Absences)

const express = require('express');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const { uploadProof } = require('../middleware/upload');
const c = require('../controllers/justificationController');

const router = express.Router();
router.use(auth);

const student = requireRole('student');
const admin = requireRole('admin');

router.post('/', student, uploadProof.single('proof'), c.createJustification); // image or PDF
router.get('/mine', student, c.myJustifications);
router.get('/', admin, c.listJustifications);
router.get('/:id', c.getJustification); //             its student or an admin (checked in the controller)
router.get('/:id/proof', c.getProof); //               the file: its student or an admin
router.patch('/:id/approve', admin, c.approve); //  absences - 1
router.patch('/:id/reject', admin, c.reject); //    { reason } required

module.exports = router;
