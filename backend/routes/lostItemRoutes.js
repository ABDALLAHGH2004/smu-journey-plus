// routes/lostItemRoutes.js  -> /api/lost-items  (Module 1 – Lost & Found)
// Every route needs a logged-in user (router.use(auth) runs before all of them).
// Who may edit / delete is checked in the controller (owner or admin).

const express = require('express');
const auth = require('../middleware/auth');
const { uploadPhoto } = require('../middleware/upload');
const c = require('../controllers/lostItemController');

const router = express.Router();
router.use(auth);

router.get('/', c.listItems); //                                list + filters
router.get('/:id', c.getItem); //                               one item
router.post('/', uploadPhoto.single('photo'), c.createItem); //      post (optional photo)
router.patch('/:id', uploadPhoto.single('photo'), c.updateItem); //  edit (owner)
router.patch('/:id/return', c.markReturned); //                 mark returned (owner)
router.delete('/:id', c.deleteItem); //                         delete (owner or admin)

module.exports = router;
