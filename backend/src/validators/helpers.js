const { AppError } = require('../middlewares/errorHandler');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const HEX_REGEX = /^#[0-9A-Fa-f]{6}$/;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isEmail(value) {
  return typeof value === 'string' && EMAIL_REGEX.test(value.trim());
}

function isHexColor(value) {
  return typeof value === 'string' && HEX_REGEX.test(value);
}

function isUuid(value) {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

function isPositiveInt(value) {
  return Number.isInteger(value) && value > 0;
}

function isString(value, min = 1, max = 255) {
  return typeof value === 'string' && value.trim().length >= min && value.trim().length <= max;
}

function isNumberBetween(value, min, max) {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

function finishValidation(errors, next) {
  if (errors.length > 0) {
    return next(new AppError(422, 'Datos de entrada inválidos.', errors));
  }
  return next();
}

function validateNumericParam(paramName = 'id') {
  return (req, res, next) => {
    const raw = req.params[paramName];
    if (!/^\d+$/.test(String(raw)) || Number(raw) <= 0) {
      return next(new AppError(400, `El parámetro ${paramName} debe ser un identificador numérico válido.`));
    }
    next();
  };
}

function validateUuidParam(paramName = 'id') {
  return (req, res, next) => {
    if (!isUuid(req.params[paramName])) {
      return next(new AppError(400, `El parámetro ${paramName} debe ser un UUID válido.`));
    }
    next();
  };
}

function isValidPassword(value) {
  return (
    typeof value === 'string' &&
    value.length >= 8 &&
    value.length <= 72 &&
    /[A-Za-z]/.test(value) &&
    /\d/.test(value)
  );
}

module.exports = {
  isEmail,
  isHexColor,
  isUuid,
  isPositiveInt,
  isString,
  isNumberBetween,
  finishValidation,
  validateNumericParam,
  validateUuidParam,
  isValidPassword
};
