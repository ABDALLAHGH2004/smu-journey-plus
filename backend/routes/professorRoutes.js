// routes/professorRoutes.js  -> /api/professors

const express = require('express');
const auth = require('../middleware/auth');
const { listProfessors, getProfessor, getSlots } = require('../controllers/professorController');

const router = express.Router();
router.use(auth);

router.get('/', listProfessors); //            all professors
router.get('/:id', getProfessor); //           one professor + their courses
router.get('/:id/slots', getSlots); //         free slots (calculated): ?from=YYYY-MM-DD&to=YYYY-MM-DD

module.exports = router;
