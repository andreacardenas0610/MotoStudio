const {
  isEmail,
  isString,
  finishValidation,
  isValidPassword
} = require('./helpers');

function validateRegisterBody(req, res, next) {
  const { nombre, correo, contrasena } = req.body || {};
  const errors = [];

  if (!isString(nombre, 2, 120)) {
    errors.push('El nombre debe tener entre 2 y 120 caracteres.');
  }
  if (!isEmail(correo)) {
    errors.push('El correo electrónico no tiene un formato válido.');
  }
  if (!isValidPassword(contrasena)) {
    errors.push('La contraseña debe tener entre 8 y 72 caracteres e incluir al menos una letra y un número.');
  }

  req.body = { nombre: (nombre || '').trim(), correo: (correo || '').trim().toLowerCase(), contrasena };
  finishValidation(errors, next);
}

function validateLoginBody(req, res, next) {
  const { correo, contrasena } = req.body || {};
  const errors = [];

  if (!isEmail(correo)) errors.push('Ingresa un correo electrónico válido.');
  if (typeof contrasena !== 'string' || contrasena.length === 0) {
    errors.push('La contraseña es obligatoria.');
  }

  req.body = { correo: (correo || '').trim().toLowerCase(), contrasena };
  finishValidation(errors, next);
}

function validateRecoverBody(req, res, next) {
  const { correo, token, nuevaContrasena } = req.body || {};
  const errors = [];

  const isReset = token !== undefined || nuevaContrasena !== undefined;
  if (!isReset && !isEmail(correo)) {
    errors.push('Ingresa un correo electrónico válido.');
  }
  if (isReset) {
    if (typeof token !== 'string' || token.trim().length < 16) {
      errors.push('El token de recuperación es inválido.');
    }
    if (!isValidPassword(nuevaContrasena)) {
      errors.push('La nueva contraseña debe tener entre 8 y 72 caracteres e incluir al menos una letra y un número.');
    }
  }

  req.body = {
    correo: (correo || '').trim().toLowerCase(),
    token: isReset ? String(token).trim() : null,
    nuevaContrasena: isReset ? nuevaContrasena : null
  };
  finishValidation(errors, next);
}

module.exports = { validateRegisterBody, validateLoginBody, validateRecoverBody };
