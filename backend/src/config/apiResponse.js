/**
 * Contrato uniforme de respuesta: { ok, message, data, errors }.
 */
function sendSuccess(res, { status = 200, message = 'Operación exitosa', data = null, meta = null } = {}) {
  const body = { ok: true, message, data, errors: null };
  if (meta) body.meta = meta;
  return res.status(status).json(body);
}

function sendError(res, { status = 500, message = 'Error interno del servidor', errors = null, data = null } = {}) {
  return res.status(status).json({ ok: false, message, data, errors: errors || [message] });
}

module.exports = { sendSuccess, sendError };
