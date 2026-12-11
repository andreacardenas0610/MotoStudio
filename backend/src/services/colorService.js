const colorModel = require('../models/colorModel');
const { AppError } = require('../middlewares/errorHandler');

const HEX_REGEX = /^#[0-9A-F]{6}$/;

async function crearPersonalizado(payload = {}) {
  const hex = typeof payload.codigoHex === 'string' ? payload.codigoHex.trim().toUpperCase() : '';
  if (!HEX_REGEX.test(hex)) {
    throw new AppError(422, 'El color debe tener formato hexadecimal #RRGGBB.');
  }
  const color = await colorModel.findOrCreateByHex(hex);
  return { id: color.id, nombre: color.nombre, codigoHex: color.codigoHex };
}

module.exports = { crearPersonalizado };
