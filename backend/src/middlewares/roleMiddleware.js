const { AppError } = require('./errorHandler');

/**
 * Verifica que el usuario autenticado tenga el rol requerido.
 * Debe ejecutarse siempre después de authMiddleware.
 */
function requireRole(rolRequerido) {
  return (req, res, next) => {
    if (!req.usuario) {
      return next(new AppError(401, 'Debes iniciar sesión para acceder a este recurso.'));
    }
    if (req.usuario.rol !== rolRequerido) {
      return next(
        new AppError(403, 'No tienes permisos para realizar esta acción.')
      );
    }
    next();
  };
}

module.exports = { requireRole };
