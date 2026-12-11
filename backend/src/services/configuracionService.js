const crypto = require('crypto');
const configuracionModel = require('../models/configuracionModel');
const vehiculoModel = require('../models/vehiculoModel');
const { withTransaction } = require('../config/db');
const { AppError } = require('../middlewares/errorHandler');

async function validarDiseno({ vehiculoId, detalles, accesoriosActivos }, { requireActive = true } = {}) {
  const vehiculo = await vehiculoModel.findAnyById(vehiculoId);
  if (!vehiculo) {
    throw new AppError(404, 'La motocicleta del diseño no existe.');
  }
  if (requireActive && vehiculo.estado !== 'activo') {
    throw new AppError(422, 'No es posible guardar diseños para una motocicleta inactiva.');
  }

  const componenteIds = [...new Set(detalles.map((detalle) => detalle.componenteId))];
  const colorIds = [...new Set(detalles.map((detalle) => detalle.colorId))];
  const acabadoIds = [...new Set(detalles.map((detalle) => detalle.acabadoId))];

  const [componentes, colores, acabados, compatibles] = await Promise.all([
    configuracionModel.findComponentesByIds(componenteIds),
    configuracionModel.findColoresByIds(colorIds),
    configuracionModel.findAcabadosByIds(acabadoIds),
    accesoriosActivos.length > 0
      ? configuracionModel.findCompatibles(vehiculoId, accesoriosActivos)
      : Promise.resolve([])
  ]);

  const componenteMap = new Map(componentes.map((row) => [row.id, row]));
  const colorMap = new Map(colores.map((row) => [row.id, row]));
  const acabadoMap = new Map(acabados.map((row) => [row.id, row]));
  const compatiblesSet = new Set(compatibles.map((row) => row.accesorioId));

  const errors = [];

  for (const detalle of detalles) {
    const componente = componenteMap.get(detalle.componenteId);
    if (!componente) {
      errors.push(`La pieza con id ${detalle.componenteId} no existe.`);
      continue;
    }
    if (componente.vehiculoId !== vehiculoId) {
      errors.push(`La pieza "${componente.nombreMalla}" no pertenece a la motocicleta seleccionada.`);
    }
    if (!componente.editable) {
      errors.push(`La pieza "${componente.nombreMalla}" está bloqueada y no puede personalizarse.`);
    }

    const color = colorMap.get(detalle.colorId);
    if (!color) {
      errors.push(`El color con id ${detalle.colorId} no existe.`);
    } else if (!color.activo) {
      errors.push(`El color "${color.nombre}" no está activo.`);
    }

    if (!acabadoMap.has(detalle.acabadoId)) {
      errors.push(`El acabado con id ${detalle.acabadoId} no existe.`);
    }
  }

  for (const accesorioId of accesoriosActivos) {
    if (!compatiblesSet.has(accesorioId)) {
      errors.push(`El accesorio con id ${accesorioId} no es compatible con esta motocicleta.`);
    }
  }

  if (errors.length > 0) {
    throw new AppError(
      422,
      'El diseño contiene piezas o accesorios no válidos para esta motocicleta.',
      errors
    );
  }
}

function mapDetalle(row) {
  const { configuracionId, ...rest } = row;
  return rest;
}

function mapDiseno(row, detalles) {
  return {
    id: row.id,
    nombreDiseno: row.nombreDiseno,
    vehiculoId: row.vehiculoId,
    vehiculo: {
      modelo: row.modelo,
      anio: row.anio,
      descripcion: row.descripcion,
      imagenPortada: row.imagenPortada,
      estado: row.vehiculoEstado,
      marca: row.marcaNombre,
      categoria: row.categoriaNombre
    },
    accesoriosActivos: (row.accesoriosActivos || []).map(Number),
    detalles: detalles.map(mapDetalle),
    rutaArchivoModelo: row.rutaArchivo || null,
    creadoEn: row.creadoEn,
    actualizadoEn: row.actualizadoEn
  };
}

async function listar(usuarioId) {
  const rows = await configuracionModel.listByUsuario(usuarioId);
  return rows.map((row) => ({
    ...row,
    accesoriosActivos: (row.accesoriosActivos || []).map(Number),
    totalPiezas: Number(row.totalPiezas),
    totalAccesorios: Number(row.totalAccesorios)
  }));
}

async function obtener(id, usuarioId) {
  const row = await configuracionModel.findRawById(id);
  if (!row) throw new AppError(404, 'El diseño solicitado no existe.');
  if (row.usuarioId !== usuarioId) {
    throw new AppError(403, 'No tienes permiso para consultar un diseño de otro usuario.');
  }
  const detail = await configuracionModel.findDetail(id);
  if (!detail) throw new AppError(404, 'El diseño solicitado no existe.');
  const detalles = await configuracionModel.findDetalles(id);
  return mapDiseno(detail, detalles);
}

async function crear(usuarioId, payload) {
  await validarDiseno(payload, { requireActive: true });
  const id = crypto.randomUUID();

  await withTransaction(async (client) => {
    await configuracionModel.create(client, {
      id,
      usuarioId,
      vehiculoId: payload.vehiculoId,
      nombreDiseno: payload.nombreDiseno,
      accesoriosActivos: payload.accesoriosActivos
    });
    await configuracionModel.replaceDetalles(client, id, payload.detalles);
  });

  return obtener(id, usuarioId);
}

async function actualizar(id, usuarioId, payload) {
  const row = await configuracionModel.findRawById(id);
  if (!row) throw new AppError(404, 'El diseño solicitado no existe.');
  if (row.usuarioId !== usuarioId) {
    throw new AppError(403, 'No tienes permiso para modificar un diseño de otro usuario.');
  }

  if (payload.detalles) {
    await validarDiseno(
      {
        vehiculoId: row.vehiculoId,
        detalles: payload.detalles,
        accesoriosActivos: payload.accesoriosActivos ?? (row.accesoriosActivos || [])
      },
      { requireActive: false }
    );
  } else if (payload.accesoriosActivos) {
    const compatibles = await configuracionModel.findCompatibles(
      row.vehiculoId,
      payload.accesoriosActivos
    );
    if (compatibles.length !== payload.accesoriosActivos.length) {
      throw new AppError(
        422,
        'Uno o más accesorios no son compatibles con esta motocicleta.'
      );
    }
  }

  await withTransaction(async (client) => {
    await configuracionModel.updateMeta(client, id, {
      nombreDiseno: payload.nombreDiseno,
      accesoriosActivos: payload.accesoriosActivos
    });
    if (payload.detalles) {
      await configuracionModel.replaceDetalles(client, id, payload.detalles);
    }
  });

  return obtener(id, usuarioId);
}

async function eliminar(id, usuarioId) {
  const row = await configuracionModel.findRawById(id);
  if (!row) throw new AppError(404, 'El diseño solicitado no existe.');
  if (row.usuarioId !== usuarioId) {
    throw new AppError(403, 'No tienes permiso para eliminar un diseño de otro usuario.');
  }
  await configuracionModel.remove(id);
  return { id };
}

module.exports = { listar, obtener, crear, actualizar, eliminar, validarDiseno };
