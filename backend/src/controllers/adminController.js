const adminService = require('../services/adminService');
const { buildStorageUrl } = require('../config/storage');
const { sendSuccess } = require('../config/apiResponse');
const { asyncHandler } = require('../middlewares/errorHandler');

function presentarVehiculo(req, row) {
  return {
    ...row,
    modelo3dUrl: row.rutaArchivo ? buildStorageUrl(req, row.rutaArchivo) : null
  };
}

const catalogos = asyncHandler(async (req, res) => {
  const data = await adminService.obtenerCatalogos();
  return sendSuccess(res, { message: 'Catálogos maestros.', data });
});

const resumen = asyncHandler(async (req, res) => {
  const data = await adminService.resumen();
  return sendSuccess(res, { message: 'Resumen administrativo.', data });
});

/* Marcas */
const listarMarcas = asyncHandler(async (req, res) => {
  const data = (await adminService.obtenerCatalogos()).marcas;
  return sendSuccess(res, { message: 'Marcas registradas.', data });
});
const crearMarca = asyncHandler(async (req, res) => {
  const data = await adminService.crearMarca(req.body);
  return sendSuccess(res, { status: 201, message: 'Marca creada.', data });
});
const actualizarMarca = asyncHandler(async (req, res) => {
  const data = await adminService.actualizarMarca(Number(req.params.id), req.body);
  return sendSuccess(res, { message: 'Marca actualizada.', data });
});
const eliminarMarca = asyncHandler(async (req, res) => {
  const data = await adminService.eliminarMarca(Number(req.params.id));
  return sendSuccess(res, { message: 'Marca desactivada.', data });
});

/* Categorías */
const listarCategorias = asyncHandler(async (req, res) => {
  const data = (await adminService.obtenerCatalogos()).categorias;
  return sendSuccess(res, { message: 'Categorías registradas.', data });
});
const crearCategoria = asyncHandler(async (req, res) => {
  const data = await adminService.crearCategoria(req.body);
  return sendSuccess(res, { status: 201, message: 'Categoría creada.', data });
});
const actualizarCategoria = asyncHandler(async (req, res) => {
  const data = await adminService.actualizarCategoria(Number(req.params.id), req.body);
  return sendSuccess(res, { message: 'Categoría actualizada.', data });
});
const eliminarCategoria = asyncHandler(async (req, res) => {
  const data = await adminService.eliminarCategoria(Number(req.params.id));
  return sendSuccess(res, { message: 'Categoría desactivada.', data });
});

/* Colores */
const listarColores = asyncHandler(async (req, res) => {
  const data = (await adminService.obtenerCatalogos()).colores;
  return sendSuccess(res, { message: 'Colores registrados.', data });
});
const crearColor = asyncHandler(async (req, res) => {
  const data = await adminService.crearColor(req.body);
  return sendSuccess(res, { status: 201, message: 'Color creado.', data });
});
const actualizarColor = asyncHandler(async (req, res) => {
  const data = await adminService.actualizarColor(Number(req.params.id), req.body);
  return sendSuccess(res, { message: 'Color actualizado.', data });
});
const eliminarColor = asyncHandler(async (req, res) => {
  const data = await adminService.eliminarColor(Number(req.params.id));
  return sendSuccess(res, { message: 'Color desactivado.', data });
});

/* Acabados */
const listarAcabados = asyncHandler(async (req, res) => {
  const data = (await adminService.obtenerCatalogos()).acabados;
  return sendSuccess(res, { message: 'Acabados registrados.', data });
});
const crearAcabado = asyncHandler(async (req, res) => {
  const data = await adminService.crearAcabado(req.body);
  return sendSuccess(res, { status: 201, message: 'Acabado creado.', data });
});
const actualizarAcabado = asyncHandler(async (req, res) => {
  const data = await adminService.actualizarAcabado(Number(req.params.id), req.body);
  return sendSuccess(res, { message: 'Acabado actualizado.', data });
});
const eliminarAcabado = asyncHandler(async (req, res) => {
  const data = await adminService.eliminarAcabado(Number(req.params.id));
  return sendSuccess(res, { message: 'Acabado eliminado.', data });
});

/* Vehículos */
const listarVehiculos = asyncHandler(async (req, res) => {
  const rows = await adminService.listarVehiculos();
  return sendSuccess(res, {
    message: 'Inventario de motocicletas.',
    data: rows.map((row) => presentarVehiculo(req, row))
  });
});
const crearVehiculo = asyncHandler(async (req, res) => {
  const row = await adminService.crearVehiculo(req.body);
  return sendSuccess(res, {
    status: 201,
    message: 'Motocicleta creada.',
    data: presentarVehiculo(req, row)
  });
});
const actualizarVehiculo = asyncHandler(async (req, res) => {
  const row = await adminService.actualizarVehiculo(Number(req.params.id), req.body);
  return sendSuccess(res, { message: 'Motocicleta actualizada.', data: presentarVehiculo(req, row) });
});
const cambiarEstadoVehiculo = asyncHandler(async (req, res) => {
  const data = await adminService.cambiarEstadoVehiculo(Number(req.params.id), req.body.estado);
  return sendSuccess(res, { message: 'Estado de la motocicleta actualizado.', data });
});

/* Componentes */
const listarComponentes = asyncHandler(async (req, res) => {
  const vehiculoId = req.query.vehiculoId ? Number(req.query.vehiculoId) : null;
  const data = await adminService.listarComponentes(vehiculoId);
  return sendSuccess(res, { message: 'Componentes registrados.', data });
});
const crearComponente = asyncHandler(async (req, res) => {
  const data = await adminService.crearComponente(req.body);
  return sendSuccess(res, { status: 201, message: 'Componente creado.', data });
});
const actualizarComponente = asyncHandler(async (req, res) => {
  const data = await adminService.actualizarComponente(Number(req.params.id), req.body);
  return sendSuccess(res, { message: 'Componente actualizado.', data });
});
const eliminarComponente = asyncHandler(async (req, res) => {
  const data = await adminService.eliminarComponente(Number(req.params.id));
  return sendSuccess(res, { message: 'Componente eliminado.', data });
});

/* Accesorios */
const listarAccesorios = asyncHandler(async (req, res) => {
  const data = await adminService.listarAccesorios();
  return sendSuccess(res, { message: 'Accesorios registrados.', data });
});
const crearAccesorio = asyncHandler(async (req, res) => {
  const data = await adminService.crearAccesorio(req.body);
  return sendSuccess(res, { status: 201, message: 'Accesorio creado.', data });
});
const actualizarAccesorio = asyncHandler(async (req, res) => {
  const data = await adminService.actualizarAccesorio(Number(req.params.id), req.body);
  return sendSuccess(res, { message: 'Accesorio actualizado.', data });
});
const eliminarAccesorio = asyncHandler(async (req, res) => {
  const data = await adminService.eliminarAccesorio(Number(req.params.id));
  return sendSuccess(res, { message: 'Accesorio desactivado.', data });
});

/* Compatibilidad */
const listarCompatibilidad = asyncHandler(async (req, res) => {
  const vehiculoId = req.query.vehiculoId ? Number(req.query.vehiculoId) : null;
  const data = await adminService.listarCompatibilidad(vehiculoId);
  return sendSuccess(res, { message: 'Reglas de compatibilidad.', data });
});
const crearCompatibilidad = asyncHandler(async (req, res) => {
  const data = await adminService.crearCompatibilidad(req.body);
  return sendSuccess(res, { status: 201, message: 'Compatibilidad registrada.', data });
});
const eliminarCompatibilidad = asyncHandler(async (req, res) => {
  const data = await adminService.eliminarCompatibilidad(Number(req.params.id));
  return sendSuccess(res, { message: 'Compatibilidad eliminada.', data });
});

/* Modelos 3D */
const subirModelo3d = asyncHandler(async (req, res) => {
  const row = await adminService.subirModelo3d(Number(req.params.vehiculoId), req.file);
  return sendSuccess(res, {
    status: 201,
    message: 'Modelo 3D validado y almacenado correctamente.',
    data: { ...row, url: buildStorageUrl(req, row.rutaArchivo) }
  });
});

module.exports = {
  catalogos,
  resumen,
  listarMarcas,
  crearMarca,
  actualizarMarca,
  eliminarMarca,
  listarCategorias,
  crearCategoria,
  actualizarCategoria,
  eliminarCategoria,
  listarColores,
  crearColor,
  actualizarColor,
  eliminarColor,
  listarAcabados,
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
  subirModelo3d
};
