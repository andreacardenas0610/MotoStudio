const express = require('express');
const vehiculoController = require('../controllers/vehiculoController');
const { validateNumericParam } = require('../validators/helpers');

const router = express.Router();

router.get('/', vehiculoController.listar);
router.get('/:id', validateNumericParam('id'), vehiculoController.detalle);

module.exports = router;
