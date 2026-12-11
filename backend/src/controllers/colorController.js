const colorService = require('../services/colorService');
const { sendSuccess } = require('../config/apiResponse');
const { asyncHandler } = require('../middlewares/errorHandler');

const crear = asyncHandler(async (req, res) => {
  const color = await colorService.crearPersonalizado(req.body);
  return sendSuccess(res, {
    message: 'Color personalizado listo para usar.',
    data: color
  });
});

module.exports = { crear };
