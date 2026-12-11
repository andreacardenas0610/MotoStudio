const express = require('express');
const colorController = require('../controllers/colorController');

const router = express.Router();

router.post('/', colorController.crear);

module.exports = router;
