const authService = require('../services/authService');
const { sendSuccess } = require('../config/apiResponse');
const { asyncHandler } = require('../middlewares/errorHandler');

const register = asyncHandler(async (req, res) => {
  const data = await authService.register(req.body);
  return sendSuccess(res, {
    status: 201,
    message: 'Cuenta creada correctamente. ¡Bienvenido a MotoStudio!',
    data
  });
});

const login = asyncHandler(async (req, res) => {
  const data = await authService.login(req.body);
  return sendSuccess(res, { message: 'Sesión iniciada correctamente.', data });
});

const logout = asyncHandler(async (req, res) => {
  const data = authService.logout();
  return sendSuccess(res, { message: 'Sesión cerrada.', data });
});

const recover = asyncHandler(async (req, res) => {
  const data = await authService.recover(req.body);
  return sendSuccess(res, {
    message: data.restablecida
      ? 'Contraseña restablecida correctamente.'
      : 'Solicitud de recuperación procesada.',
    data
  });
});

const me = asyncHandler(async (req, res) => {
  const data = await authService.me(req.usuario.id);
  return sendSuccess(res, { message: 'Sesión activa.', data });
});

module.exports = { register, login, logout, recover, me };
