const configuracionService = require('../services/configuracionService');
const { buildStorageUrl } = require('../config/storage');
const { sendSuccess } = require('../config/apiResponse');
const { asyncHandler } = require('../middlewares/errorHandler');

function presentarDiseno(req, diseno) {
  const { rutaArchivoModelo, ...rest } = diseno;
  return {
    ...rest,
    modelo3dUrl: rutaArchivoModelo ? buildStorageUrl(req, rutaArchivoModelo) : null
  };
}

const listar = asyncHandler(async (req, res) => {
  const disenos = await configuracionService.listar(req.usuario.id);
  return sendSuccess(res, {
    message: 'Tus diseños guardados.',
    data: disenos,
    meta: { total: disenos.length }
  });
});

const obtener = asyncHandler(async (req, res) => {
  const diseno = await configuracionService.obtener(req.params.id, req.usuario.id);
  return sendSuccess(res, {
    message: 'Diseño cargado.',
    data: presentarDiseno(req, diseno)
  });
});

const crear = asyncHandler(async (req, res) => {
  const diseno = await configuracionService.crear(req.usuario.id, req.body);
  return sendSuccess(res, {
    status: 201,
    message: 'Diseño guardado correctamente.',
    data: presentarDiseno(req, diseno)
  });
});

const actualizar = asyncHandler(async (req, res) => {
  const diseno = await configuracionService.actualizar(req.params.id, req.usuario.id, req.body);
  return sendSuccess(res, {
    message: 'Diseño actualizado correctamente.',
    data: presentarDiseno(req, diseno)
  });
});

const eliminar = asyncHandler(async (req, res) => {
  const data = await configuracionService.eliminar(req.params.id, req.usuario.id);
  return sendSuccess(res, { message: 'Diseño eliminado.', data });
});

module.exports = { listar, obtener, crear, actualizar, eliminar };
