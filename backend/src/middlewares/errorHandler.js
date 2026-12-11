class AppError extends Error {
  constructor(status, message, errors = null) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.errors = errors;
    this.isOperational = true;
  }
}

const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

function notFoundHandler(req, res) {
  res.status(404).json({
    ok: false,
    message: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
    data: null,
    errors: ['Ruta no encontrada']
  });
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  let status = error.status || 500;
  let message = error.message || 'Error interno del servidor';
  let errors = error.errors || null;

  if (error.name === 'MulterError') {
    status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    message =
      error.code === 'LIMIT_FILE_SIZE'
        ? 'El archivo excede el tamaño máximo permitido.'
        : `Error al recibir el archivo: ${error.code}`;
    errors = [message];
  }

  if (error.code === '23505') {
    status = 409;
    message = 'Ya existe un registro con esos datos.';
    errors = [message];
  } else if (error.code === '23503') {
    status = 409;
    message =
      'La operación está bloqueada por integridad referencial (el registro tiene datos relacionados).';
    errors = [message];
  } else if (error.code === '23514') {
    status = 422;
    message = 'Los datos no cumplen una restricción de validación.';
    errors = [message];
  } else if (error.code === '22P02') {
    status = 400;
    message = 'Formato de identificador o valor inválido.';
    errors = [message];
  } else if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
    status = 503;
    message = 'No fue posible conectar con la base de datos.';
    errors = [message];
  }

  if (status >= 500) {
    message = 'Error interno del servidor';
    errors = ['Ocurrió un error inesperado. Intenta nuevamente.'];
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error(`[error] ${req.method} ${req.originalUrl} →`, error);
  }

  res.status(status).json({ ok: false, message, data: null, errors });
}

module.exports = { AppError, asyncHandler, errorHandler, notFoundHandler };
