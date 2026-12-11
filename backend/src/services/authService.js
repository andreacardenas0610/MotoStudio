const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { env } = require('../config/env');
const usuarioModel = require('../models/usuarioModel');
const { AppError } = require('../middlewares/errorHandler');

const BCRYPT_ROUNDS = 10;
// Hash de referencia usado para igualar el tiempo de respuesta cuando el correo no existe.
const DUMMY_HASH = '$2a$10$ANeYnTpJ4Jt3HEARQ.KdtOyy8z6a1X3AqajHnwbIM4WE.YZx8Jsoa';

function signToken(usuario) {
  return jwt.sign(
    { sub: usuario.id, rol: usuario.rol },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function publicUser(usuario) {
  return {
    id: usuario.id,
    nombre: usuario.nombre,
    correo: usuario.correo,
    rol: usuario.rol,
    creadoEn: usuario.creadoEn || null
  };
}

async function register({ nombre, correo, contrasena }) {
  const existente = await usuarioModel.findByCorreo(correo);
  if (existente) {
    throw new AppError(409, 'Ya existe una cuenta registrada con ese correo electrónico.');
  }

  const rol = await usuarioModel.findRolByName('Usuario');
  if (!rol) {
    throw new AppError(500, 'La configuración de roles del sistema está incompleta.');
  }

  const contrasenaHash = await bcrypt.hash(contrasena, BCRYPT_ROUNDS);
  const id = crypto.randomUUID();
  await usuarioModel.create({ id, nombre, correo, contrasenaHash, rolId: rol.id });

  const usuario = await usuarioModel.findById(id);
  return { token: signToken(usuario), usuario: publicUser(usuario) };
}

async function login({ correo, contrasena }) {
  const usuario = await usuarioModel.findByCorreo(correo);
  if (!usuario) {
    await bcrypt.compare(contrasena, DUMMY_HASH);
    throw new AppError(401, 'Correo o contraseña incorrectos.');
  }

  const coincide = await bcrypt.compare(contrasena, usuario.contrasenaHash);
  if (!coincide) {
    throw new AppError(401, 'Correo o contraseña incorrectos.');
  }

  return { token: signToken(usuario), usuario: publicUser(usuario) };
}

async function me(usuarioId) {
  const usuario = await usuarioModel.findById(usuarioId);
  if (!usuario) throw new AppError(404, 'Usuario no encontrado.');
  return publicUser(usuario);
}

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

async function recover({ correo, token, nuevaContrasena }) {
  if (token && nuevaContrasena) {
    const usuario = await usuarioModel.findByRecoveryToken(hashToken(token));
    if (!usuario) {
      throw new AppError(422, 'El token de recuperación es inválido o ya expiró.');
    }
    const contrasenaHash = await bcrypt.hash(nuevaContrasena, BCRYPT_ROUNDS);
    await usuarioModel.updatePassword(usuario.id, contrasenaHash);
    return {
      restablecida: true,
      mensaje: 'Tu contraseña fue actualizada. Ya puedes iniciar sesión.'
    };
  }

  const usuario = await usuarioModel.findByCorreo(correo);
  if (usuario) {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + env.resetTokenMinutes * 60 * 1000);
    await usuarioModel.saveRecoveryToken(usuario.id, hashToken(rawToken), expiresAt);
    return {
      restablecida: false,
      mensaje:
        'Si el correo está registrado, recibirás las instrucciones para restablecer tu contraseña.',
      // En producción este token debe enviarse por correo, nunca en la respuesta HTTP.
      tokenRecuperacion: env.isProduction ? undefined : rawToken,
      expiraEnMinutos: env.resetTokenMinutes
    };
  }

  return {
    restablecida: false,
    mensaje:
      'Si el correo está registrado, recibirás las instrucciones para restablecer tu contraseña.'
  };
}

function logout() {
  return { mensaje: 'Sesión cerrada correctamente. El token fue descartado por el cliente.' };
}

module.exports = { register, login, me, recover, logout, BCRYPT_ROUNDS };
