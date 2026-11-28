// routes/configRoutes.js  -> /api/config  (public: loaded before the login page)

const express = require('express');
const { getConfig } = require('../controllers/configController');

const router = express.Router();
router.get('/', getConfig);

module.exports = router;
