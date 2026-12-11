const jwt = require('jsonwebtoken');
const { env } = require('../config/env');
const usuarioModel = require('../models/usuarioModel');
const { AppError } = require('./errorHandler');

async function authMiddleware(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw new AppError(401, 'Debes iniciar sesión para acceder a este recurso.');
    }

    let payload;
    try {
      payload = jwt.verify(token, env.jwtSecret);
    } catch (error) {
      throw new AppError(401, 'Tu sesión expiró o el token no es válido. Inicia sesión nuevamente.');
    }

    const usuario = await usuarioModel.findById(payload.sub);
    if (!usuario) {
      throw new AppError(401, 'La cuenta asociada a la sesión ya no existe.');
    }

    req.usuario = usuario;
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = { authMiddleware };
