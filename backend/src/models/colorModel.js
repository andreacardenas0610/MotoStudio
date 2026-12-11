const { query } = require('../config/db');

const SELECT_COLOR = `
  SELECT id, nombre, codigo_hex AS "codigoHex", activo
    FROM color
`;

async function findByHex(hex) {
  const { rows } = await query(
    `${SELECT_COLOR} WHERE UPPER(codigo_hex) = $1 ORDER BY id LIMIT 1`,
    [hex]
  );
  return rows[0] || null;
}

async function findOrCreateByHex(hex) {
  const existente = await findByHex(hex);
  if (existente) {
    if (!existente.activo) {
      await query('UPDATE color SET activo = TRUE WHERE id = $1', [existente.id]);
      existente.activo = true;
    }
    return existente;
  }

  const nombre = `Personalizado ${hex}`;
  const { rows } = await query(
    `INSERT INTO color (nombre, codigo_hex, activo)
     VALUES ($1, $2, TRUE)
     ON CONFLICT (nombre) DO UPDATE SET activo = TRUE
     RETURNING id, nombre, codigo_hex AS "codigoHex", activo`,
    [nombre, hex]
  );
  return rows[0];
}

module.exports = { findByHex, findOrCreateByHex };
