const { query } = require('../config/db');

const BASE_SELECT = `
  SELECT
    v.id,
    v.modelo,
    v.anio,
    v.descripcion,
    v.imagen_portada AS "imagenPortada",
    v.estado,
    v.creado_en AS "creadoEn",
    m.id AS "marcaId",
    m.nombre AS "marcaNombre",
    c.id AS "categoriaId",
    c.nombre AS "categoriaNombre",
    mo.ruta_archivo AS "rutaArchivo",
    mo.tamano_bytes AS "tamanoBytes",
    mo.actualizado_en AS "modeloActualizadoEn"
  FROM vehiculo v
  JOIN marca m ON m.id = v.marca_id
  JOIN categoria c ON c.id = v.categoria_id
  LEFT JOIN modelo_3d mo ON mo.vehiculo_id = v.id
`;

async function findActive({ q = '', marcaId = null, categoriaId = null } = {}) {
  const term = q && q.trim() ? `%${q.trim()}%` : null;
  const { rows } = await query(
    `${BASE_SELECT}
     WHERE v.estado = 'activo'
       AND mo.id IS NOT NULL
       AND ($1::text IS NULL OR v.modelo ILIKE $1 OR m.nombre ILIKE $1 OR c.nombre ILIKE $1)
       AND ($2::int IS NULL OR v.marca_id = $2)
       AND ($3::int IS NULL OR v.categoria_id = $3)
     ORDER BY v.creado_en DESC, v.id DESC`,
    [term, marcaId, categoriaId]
  );
  return rows;
}

async function findActiveById(id) {
  const { rows } = await query(
    `${BASE_SELECT}
      WHERE v.id = $1
        AND v.estado = 'activo'
        AND m.activo = TRUE
        AND c.activo = TRUE
        AND mo.id IS NOT NULL
      LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function findAnyById(id) {
  const { rows } = await query(`${BASE_SELECT} WHERE v.id = $1 LIMIT 1`, [id]);
  return rows[0] || null;
}

async function findComponentes(vehiculoId) {
  const { rows } = await query(
    `SELECT
        co.id,
        co.nombre_malla AS "nombreMalla",
        co.etiqueta_visible AS "etiquetaVisible",
        co.editable,
        co.color_base_hex AS "colorBaseHex",
        co.acabado_base_id AS "acabadoBaseId",
        ac.nombre AS "acabadoBaseNombre",
        ac.roughness,
        ac.metalness,
        ac.clearcoat
       FROM componente co
       JOIN acabado ac ON ac.id = co.acabado_base_id
      WHERE co.vehiculo_id = $1
      ORDER BY co.id`,
    [vehiculoId]
  );
  return rows.map((row) => ({
    ...row,
    roughness: Number(row.roughness),
    metalness: Number(row.metalness),
    clearcoat: Number(row.clearcoat)
  }));
}

async function findColoresActivos() {
  const { rows } = await query(
    `SELECT id, nombre, codigo_hex AS "codigoHex"
       FROM color
      WHERE activo = TRUE
      ORDER BY nombre`
  );
  return rows;
}

async function findAcabados() {
  const { rows } = await query(
    `SELECT id, nombre, roughness, metalness, clearcoat
       FROM acabado
      ORDER BY id`
  );
  return rows.map((row) => ({
    ...row,
    roughness: Number(row.roughness),
    metalness: Number(row.metalness),
    clearcoat: Number(row.clearcoat)
  }));
}

async function findAccesoriosCompatibles(vehiculoId) {
  const { rows } = await query(
    `SELECT a.id, a.nombre, a.tipo, a.descripcion,
            a.nombre_malla_3d AS "nombreMalla3d"
       FROM accesorio a
       JOIN compatibilidad cp ON cp.accesorio_id = a.id
      WHERE cp.vehiculo_id = $1
        AND a.activo = TRUE
      ORDER BY a.nombre`,
    [vehiculoId]
  );
  return rows;
}

async function findFiltros() {
  const [marcas, categorias] = await Promise.all([
    query(
      `SELECT DISTINCT m.id, m.nombre
         FROM marca m
         JOIN vehiculo v ON v.marca_id = m.id
        WHERE m.activo = TRUE AND v.estado = 'activo'
        ORDER BY m.nombre`
    ),
    query(
      `SELECT DISTINCT c.id, c.nombre
         FROM categoria c
         JOIN vehiculo v ON v.categoria_id = c.id
        WHERE c.activo = TRUE AND v.estado = 'activo'
        ORDER BY c.nombre`
    )
  ]);
  return { marcas: marcas.rows, categorias: categorias.rows };
}

module.exports = {
  findActive,
  findActiveById,
  findAnyById,
  findComponentes,
  findColoresActivos,
  findAcabados,
  findAccesoriosCompatibles,
  findFiltros
};
