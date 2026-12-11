const { query } = require('../config/db');

const PUBLIC_FIELDS = `
  u.id,
  u.nombre,
  u.correo,
  u.rol_id AS "rolId",
  r.nombre AS rol,
  u.creado_en AS "creadoEn"
`;

async function findByCorreo(correo) {
  const { rows } = await query(
    `SELECT ${PUBLIC_FIELDS}, u.contrasena_hash AS "contrasenaHash"
       FROM usuario u
       JOIN rol r ON r.id = u.rol_id
      WHERE LOWER(u.correo) = LOWER($1)
      LIMIT 1`,
    [correo]
  );
  return rows[0] || null;
}

async function findById(id) {
  const { rows } = await query(
    `SELECT ${PUBLIC_FIELDS}
       FROM usuario u
       JOIN rol r ON r.id = u.rol_id
      WHERE u.id = $1
      LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function findRolByName(nombre) {
  const { rows } = await query('SELECT id, nombre FROM rol WHERE nombre = $1 LIMIT 1', [nombre]);
  return rows[0] || null;
}

async function create({ id, nombre, correo, contrasenaHash, rolId }) {
  const { rows } = await query(
    `INSERT INTO usuario (id, nombre, correo, contrasena_hash, rol_id)
     VALUES ($1, $2, LOWER($3), $4, $5)
     RETURNING id`,
    [id, nombre, correo, contrasenaHash, rolId]
  );
  return rows[0];
}

async function updatePassword(id, contrasenaHash) {
  await query(
    `UPDATE usuario
        SET contrasena_hash = $2,
            token_recuperacion = NULL,
            expiracion_token = NULL
      WHERE id = $1`,
    [id, contrasenaHash]
  );
}

async function saveRecoveryToken(id, tokenHash, expiresAt) {
  await query(
    `UPDATE usuario
        SET token_recuperacion = $2,
            expiracion_token = $3
      WHERE id = $1`,
    [id, tokenHash, expiresAt]
  );
}

async function findByRecoveryToken(tokenHash) {
  const { rows } = await query(
    `SELECT u.id, u.correo, r.nombre AS rol
       FROM usuario u
       JOIN rol r ON r.id = u.rol_id
      WHERE u.token_recuperacion = $1
        AND u.expiracion_token IS NOT NULL
        AND u.expiracion_token > NOW()
      LIMIT 1`,
    [tokenHash]
  );
  return rows[0] || null;
}

module.exports = {
  findByCorreo,
  findById,
  findRolByName,
  create,
  updatePassword,
  saveRecoveryToken,
  findByRecoveryToken
};
