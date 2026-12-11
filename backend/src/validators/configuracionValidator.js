const {
  isString,
  isPositiveInt,
  finishValidation
} = require('./helpers');
const { AppError } = require('../middlewares/errorHandler');

function normalizeIds(value, label, errors) {
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    errors.push(`${label} debe ser un arreglo.`);
    return [];
  }
  const normalized = [];
  for (const item of value) {
    if (!isPositiveInt(item)) {
      errors.push(`${label} contiene un identificador inválido.`);
      return [];
    }
    normalized.push(item);
  }
  const unique = new Set(normalized);
  if (unique.size !== normalized.length) {
    errors.push(`${label} contiene identificadores duplicados.`);
  }
  return [...unique];
}

function validateDetalles(detalles, errors) {
  if (!Array.isArray(detalles) || detalles.length === 0) {
    errors.push('Debes incluir al menos una pieza personalizada.');
    return [];
  }
  const normalized = [];
  const seen = new Set();
  for (const detalle of detalles) {
    if (
      !detalle ||
      !isPositiveInt(detalle.componenteId) ||
      !isPositiveInt(detalle.colorId) ||
      !isPositiveInt(detalle.acabadoId)
    ) {
      errors.push('Cada detalle debe incluir componenteId, colorId y acabadoId válidos.');
      return [];
    }
    if (seen.has(detalle.componenteId)) {
      errors.push('No se puede repetir el mismo componente en un diseño.');
      return [];
    }
    seen.add(detalle.componenteId);
    normalized.push({
      componenteId: detalle.componenteId,
      colorId: detalle.colorId,
      acabadoId: detalle.acabadoId
    });
  }
  return normalized;
}

function validateCreateBody(req, res, next) {
  const body = req.body || {};
  const errors = [];

  if (!isPositiveInt(body.vehiculoId)) {
    errors.push('El vehículo es obligatorio.');
  }
  if (!isString(body.nombreDiseno, 1, 120)) {
    errors.push('El nombre del diseño debe tener entre 1 y 120 caracteres.');
  }

  const accesorios = normalizeIds(body.accesoriosActivos, 'accesoriosActivos', errors);
  const detalles = validateDetalles(body.detalles, errors);

  req.body = {
    vehiculoId: body.vehiculoId,
    nombreDiseno: typeof body.nombreDiseno === 'string' ? body.nombreDiseno.trim() : '',
    accesoriosActivos: accesorios,
    detalles
  };
  finishValidation(errors, next);
}

function validateUpdateBody(req, res, next) {
  const body = req.body || {};
  const errors = [];
  const hasNombre = body.nombreDiseno !== undefined;
  const hasAccesorios = body.accesoriosActivos !== undefined;
  const hasDetalles = body.detalles !== undefined;

  if (!hasNombre && !hasAccesorios && !hasDetalles) {
    return next(new AppError(422, 'Debes enviar al menos un campo para actualizar.'));
  }

  if (hasNombre && !isString(body.nombreDiseno, 1, 120)) {
    errors.push('El nombre del diseño debe tener entre 1 y 120 caracteres.');
  }

  const accesorios = hasAccesorios
    ? normalizeIds(body.accesoriosActivos, 'accesoriosActivos', errors)
    : undefined;
  const detalles = hasDetalles ? validateDetalles(body.detalles, errors) : undefined;

  req.body = {
    nombreDiseno: hasNombre ? body.nombreDiseno.trim() : undefined,
    accesoriosActivos: accesorios,
    detalles
  };
  finishValidation(errors, next);
}

module.exports = { validateCreateBody, validateUpdateBody };
