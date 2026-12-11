const adminModel = require('../models/adminModel');
const glbService = require('./glbService');
const { AppError } = require('../middlewares/errorHandler');

/* --------------------------------- Catálogos -------------------------------- */
async function obtenerCatalogos() {
  const [marcas, categorias, colores, acabados] = await Promise.all([
    adminModel.listMarcas(),
    adminModel.listCategorias(),
    adminModel.listColores(),
    adminModel.listAcabados()
  ]);
  return { marcas, categorias, colores, acabados };
}

async function crearMarca(payload) {
  return adminModel.createMarca(payload);
}
async function actualizarMarca(id, payload) {
  const row = await adminModel.updateMarca(id, payload);
  if (!row) throw new AppError(404, 'La marca no existe.');
  return row;
}
async function eliminarMarca(id) {
  return actualizarMarca(id, { activo: false });
}

async function crearCategoria(payload) {
  return adminModel.createCategoria(payload);
}
async function actualizarCategoria(id, payload) {
  const row = await adminModel.updateCategoria(id, payload);
  if (!row) throw new AppError(404, 'La categoría no existe.');
  return row;
}
async function eliminarCategoria(id) {
  return actualizarCategoria(id, { activo: false });
}

async function crearColor(payload) {
  return adminModel.createColor(payload);
}
async function actualizarColor(id, payload) {
  const row = await adminModel.updateColor(id, payload);
  if (!row) throw new AppError(404, 'El color no existe.');
  return row;
}
async function eliminarColor(id) {
  return actualizarColor(id, { activo: false });
}

async function crearAcabado(payload) {
  return adminModel.createAcabado(payload);
}
async function actualizarAcabado(id, payload) {
  const row = await adminModel.updateAcabado(id, payload);
  if (!row) throw new AppError(404, 'El acabado no existe.');
  return row;
}
async function eliminarAcabado(id) {
  const deleted = await adminModel.deleteAcabado(id);
  if (!deleted) throw new AppError(404, 'El acabado no existe.');
  return { id };
}

/* --------------------------------- Vehículos -------------------------------- */
async function listarVehiculos() {
  return adminModel.listVehiculos();
}

async function crearVehiculo(payload) {
  const created = await adminModel.createVehiculo(payload);
  return adminModel.findVehiculoById(created.id);
}

async function actualizarVehiculo(id, payload) {
  const current = await adminModel.findVehiculoById(id);
  if (!current) throw new AppError(404, 'La motocicleta no existe.');
  await adminModel.updateVehiculo(id, payload);
  return adminModel.findVehiculoById(id);
}

async function cambiarEstadoVehiculo(id, estado) {
  const row = await adminModel.setVehiculoEstado(id, estado);
  if (!row) throw new AppError(404, 'La motocicleta no existe.');
  return row;
}

/* -------------------------------- Componentes ------------------------------- */
async function listarComponentes(vehiculoId) {
  return adminModel.listComponentes(vehiculoId);
}

async function crearComponente(payload) {
  const vehicle = await adminModel.findVehiculoById(payload.vehiculoId);
  if (!vehicle) throw new AppError(404, 'La motocicleta no existe.');
  return adminModel.createComponente(payload);
}

async function actualizarComponente(id, payload) {
  const row = await adminModel.updateComponente(id, payload);
  if (!row) throw new AppError(404, 'El componente no existe.');
  return row;
}

async function eliminarComponente(id) {
  const deleted = await adminModel.deleteComponente(id);
  if (!deleted) throw new AppError(404, 'El componente no existe.');
  return { id };
}

/* -------------------------------- Accesorios -------------------------------- */
async function listarAccesorios() {
  return adminModel.listAccesorios();
}

async function crearAccesorio(payload) {
  return adminModel.createAccesorio(payload);
}

async function actualizarAccesorio(id, payload) {
  const row = await adminModel.updateAccesorio(id, payload);
  if (!row) throw new AppError(404, 'El accesorio no existe.');
  return row;
}

async function eliminarAccesorio(id) {
  return actualizarAccesorio(id, { activo: false });
}

/* ------------------------------ Compatibilidad ------------------------------ */
async function listarCompatibilidad(vehiculoId) {
  return adminModel.listCompatibilidad(vehiculoId);
}

async function crearCompatibilidad(payload) {
  return adminModel.addCompatibilidad(payload.vehiculoId, payload.accesorioId);
}

async function eliminarCompatibilidad(id) {
  const deleted = await adminModel.removeCompatibilidad(id);
  if (!deleted) throw new AppError(404, 'La regla de compatibilidad no existe.');
  return { id };
}

/* --------------------------------- Modelo 3D -------------------------------- */
async function subirModelo3d(vehiculoId, file) {
  if (!file || !file.buffer) {
    throw new AppError(400, 'Debes adjuntar un archivo .glb en el campo "modelo".');
  }
  const vehicle = await adminModel.findVehiculoById(vehiculoId);
  if (!vehicle) throw new AppError(404, 'La motocicleta no existe.');

  const summary = glbService.validateGlbBuffer(file.buffer);
  const previous = await adminModel.findModelo3d(vehiculoId);
  const rutaArchivo = await glbService.saveModelFile(vehiculoId, file.buffer);

  try {
    const row = await adminModel.upsertModelo3d(vehiculoId, {
      rutaArchivo,
      tamanoBytes: file.buffer.length
    });
    if (previous && previous.rutaArchivo && previous.rutaArchivo !== rutaArchivo) {
      await glbService.removeModelFile(previous.rutaArchivo);
    }
    return { ...row, validacion: summary };
  } catch (error) {
    await glbService.removeModelFile(rutaArchivo);
    throw error;
  }
}

async function resumen() {
  return adminModel.resumen();
}

module.exports = {
  obtenerCatalogos,
  crearMarca,
  actualizarMarca,
  eliminarMarca,
  crearCategoria,
  actualizarCategoria,
  eliminarCategoria,
  crearColor,
  actualizarColor,
  eliminarColor,
  crearAcabado,
  actualizarAcabado,
  eliminarAcabado,
  listarVehiculos,
  crearVehiculo,
  actualizarVehiculo,
  cambiarEstadoVehiculo,
  listarComponentes,
  crearComponente,
  actualizarComponente,
  eliminarComponente,
  listarAccesorios,
  crearAccesorio,
  actualizarAccesorio,
  eliminarAccesorio,
  listarCompatibilidad,
  crearCompatibilidad,
  eliminarCompatibilidad,
  subirModelo3d,
  resumen
};
