const vehiculoModel = require('../models/vehiculoModel');
const { buildStorageUrl } = require('../config/storage');
const { AppError } = require('../middlewares/errorHandler');

function parseOptionalId(value, label) {
  if (value === undefined || value === null || value === '') return null;
  if (!/^\d+$/.test(String(value))) {
    throw new AppError(422, `El filtro ${label} debe ser un identificador numérico.`);
  }
  return Number(value);
}

function presentarVehiculo(row, req) {
  return {
    id: row.id,
    modelo: row.modelo,
    anio: row.anio,
    descripcion: row.descripcion,
    imagenPortada: row.imagenPortada,
    estado: row.estado,
    marca: { id: row.marcaId, nombre: row.marcaNombre },
    categoria: { id: row.categoriaId, nombre: row.categoriaNombre },
    modelo3d: row.rutaArchivo
      ? {
          url: buildStorageUrl(req, row.rutaArchivo),
          formato: 'glb',
          tamanoBytes: Number(row.tamanoBytes || 0),
          actualizadoEn: row.modeloActualizadoEn
        }
      : null
  };
}

async function listar({ q = '', marcaId, categoriaId } = {}, req) {
  const filtros = {
    q: typeof q === 'string' ? q.trim() : '',
    marcaId: parseOptionalId(marcaId, 'marca'),
    categoriaId: parseOptionalId(categoriaId, 'categoria')
  };

  const [vehiculos, opciones] = await Promise.all([
    vehiculoModel.findActive(filtros),
    vehiculoModel.findFiltros()
  ]);

  return {
    vehiculos: vehiculos.map((row) => presentarVehiculo(row, req)),
    filtros: opciones
  };
}

async function detalle(id, req) {
  const vehiculo = await vehiculoModel.findActiveById(id);
  if (!vehiculo) {
    throw new AppError(404, 'La motocicleta solicitada no está disponible en el catálogo.');
  }

  const [componentes, colores, acabados, accesorios] = await Promise.all([
    vehiculoModel.findComponentes(id),
    vehiculoModel.findColoresActivos(),
    vehiculoModel.findAcabados(),
    vehiculoModel.findAccesoriosCompatibles(id)
  ]);

  return {
    ...presentarVehiculo(vehiculo, req),
    componentes,
    colores,
    acabados,
    accesorios
  };
}

module.exports = { listar, detalle, presentarVehiculo };
