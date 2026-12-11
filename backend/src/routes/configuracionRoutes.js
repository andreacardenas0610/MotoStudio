const express = require('express');
const configuracionController = require('../controllers/configuracionController');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { validateUuidParam } = require('../validators/helpers');
const { validateCreateBody, validateUpdateBody } = require('../validators/configuracionValidator');

const router = express.Router();

router.use(authMiddleware);

router.get('/', configuracionController.listar);
router.post('/', validateCreateBody, configuracionController.crear);
router.get('/:id', validateUuidParam('id'), configuracionController.obtener);
router.put(
  '/:id',
  validateUuidParam('id'),
  validateUpdateBody,
  configuracionController.actualizar
);
router.delete('/:id', validateUuidParam('id'), configuracionController.eliminar);

module.exports = router;
