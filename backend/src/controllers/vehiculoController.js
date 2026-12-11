const vehiculoService = require('../services/vehiculoService');
const { sendSuccess } = require('../config/apiResponse');
const { asyncHandler } = require('../middlewares/errorHandler');

const listar = asyncHandler(async (req, res) => {
  const data = await vehiculoService.listar(req.query, req);
  return sendSuccess(res, {
    message: 'Catálogo de motocicletas activas.',
    data,
    meta: { total: data.vehiculos.length }
  });
});

const detalle = asyncHandler(async (req, res) => {
  const data = await vehiculoService.detalle(Number(req.params.id), req);
  return sendSuccess(res, { message: 'Detalle de la motocicleta.', data });
});

module.exports = { listar, detalle };
