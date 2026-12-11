const express = require('express');
const adminController = require('../controllers/adminController');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { requireRole } = require('../middlewares/roleMiddleware');
const { uploadGlbMiddleware } = require('../middlewares/uploadGlbMiddleware');
const { validateNumericParam } = require('../validators/helpers');
const {
  validateMarcaBody,
  validateCategoriaBody,
  validateColorBody,
  validateAcabadoBody,
  validateVehiculoBody,
  validateEstadoBody,
  validateComponenteBody,
  validateAccesorioBody,
  validateCompatibilidadBody
} = require('../validators/adminValidator');

const router = express.Router();

router.use(authMiddleware, requireRole('Admin'));

router.get('/resumen', adminController.resumen);
router.get('/catalogos', adminController.catalogos);

/* Marcas */
router.get('/marcas', adminController.listarMarcas);
router.post('/marcas', validateMarcaBody(false), adminController.crearMarca);
router.put('/marcas/:id', validateNumericParam('id'), validateMarcaBody(true), adminController.actualizarMarca);
router.delete('/marcas/:id', validateNumericParam('id'), adminController.eliminarMarca);

/* Categorías */
router.get('/categorias', adminController.listarCategorias);
router.post('/categorias', validateCategoriaBody(false), adminController.crearCategoria);
router.put('/categorias/:id', validateNumericParam('id'), validateCategoriaBody(true), adminController.actualizarCategoria);
router.delete('/categorias/:id', validateNumericParam('id'), adminController.eliminarCategoria);

/* Colores */
router.get('/colores', adminController.listarColores);
router.post('/colores', validateColorBody(false), adminController.crearColor);
router.put('/colores/:id', validateNumericParam('id'), validateColorBody(true), adminController.actualizarColor);
router.delete('/colores/:id', validateNumericParam('id'), adminController.eliminarColor);

/* Acabados */
router.get('/acabados', adminController.listarAcabados);
router.post('/acabados', validateAcabadoBody(false), adminController.crearAcabado);
router.put('/acabados/:id', validateNumericParam('id'), validateAcabadoBody(true), adminController.actualizarAcabado);
router.delete('/acabados/:id', validateNumericParam('id'), adminController.eliminarAcabado);

/* Vehículos */
router.get('/vehiculos', adminController.listarVehiculos);
router.post('/vehiculos', validateVehiculoBody(false), adminController.crearVehiculo);
router.put('/vehiculos/:id', validateNumericParam('id'), validateVehiculoBody(true), adminController.actualizarVehiculo);
router.patch('/vehiculos/:id/estado', validateNumericParam('id'), validateEstadoBody, adminController.cambiarEstadoVehiculo);

/* Componentes */
router.get('/componentes', adminController.listarComponentes);
router.post('/componentes', validateComponenteBody(false), adminController.crearComponente);
router.put('/componentes/:id', validateNumericParam('id'), validateComponenteBody(true), adminController.actualizarComponente);
router.delete('/componentes/:id', validateNumericParam('id'), adminController.eliminarComponente);

/* Accesorios */
router.get('/accesorios', adminController.listarAccesorios);
router.post('/accesorios', validateAccesorioBody(false), adminController.crearAccesorio);
router.put('/accesorios/:id', validateNumericParam('id'), validateAccesorioBody(true), adminController.actualizarAccesorio);
router.delete('/accesorios/:id', validateNumericParam('id'), adminController.eliminarAccesorio);

/* Compatibilidad */
router.get('/compatibilidad', adminController.listarCompatibilidad);
router.post('/compatibilidad', validateCompatibilidadBody, adminController.crearCompatibilidad);
router.delete('/compatibilidad/:id', validateNumericParam('id'), adminController.eliminarCompatibilidad);

/* Modelos 3D */
router.post(
  '/modelos3d/:vehiculoId',
  validateNumericParam('vehiculoId'),
  uploadGlbMiddleware,
  adminController.subirModelo3d
);

module.exports = router;
