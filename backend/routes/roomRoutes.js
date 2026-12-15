// routes/roomRoutes.js  -> /api/rooms  (Module 2 – Rooms: everyone reads, the admin writes)

const express = require('express');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const validate = require('../middleware/validate');
const { text, oneOf, integer } = require('../utils/fields');
const c = require('../controllers/roomController');

const router = express.Router();
router.use(auth);

// optional = true for an edit: only the fields sent are changed.
const roomRules = (optional) => ({
  name: text({ required: optional ? undefined : 'Name is required.', max: 60, label: 'Name' }),
  type: oneOf(['lab', 'club', 'amphitheater'], { message: 'Choose a type.', optional }),
  capacity: integer({ min: 1, max: 1000, message: 'The capacity must be between 1 and 1000.', optional }),
  building: text({ required: optional ? undefined : 'Building is required.', max: 60, label: 'Building' }),
  equipment: text({ max: 200, label: 'Equipment' }), // 'Projector, Whiteboard'
});
const admin = requireRole('admin');

router.get('/', c.listRooms);
router.post('/', admin, validate(roomRules(false)), c.createRoom);
router.get('/availability', c.getAvailability); // ?date=YYYY-MM-DD   (before '/:id')
router.get('/:id', c.getRoom);
router.patch('/:id', admin, validate(roomRules(true)), c.updateRoom);
router.delete('/:id', admin, c.deleteRoom); //    refused while something is planned in the room

module.exports = router;
