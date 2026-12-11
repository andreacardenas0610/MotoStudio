const { query } = require('../config/db');

async function listByUsuario(usuarioId) {
  const { rows } = await query(
    `SELECT
        c.id,
        c.nombre_diseno AS "nombreDiseno",
        c.accesorios_activos AS "accesoriosActivos",
        c.creado_en AS "creadoEn",
        c.actualizado_en AS "actualizadoEn",
        v.id AS "vehiculoId",
        v.modelo,
        v.anio,
        v.imagen_portada AS "imagenPortada",
        v.estado AS "vehiculoEstado",
        m.nombre AS "marcaNombre",
        cat.nombre AS "categoriaNombre",
        (SELECT COUNT(*)::int FROM detalle_configuracion d WHERE d.configuracion_id = c.id) AS "totalPiezas",
        jsonb_array_length(c.accesorios_activos) AS "totalAccesorios"
       FROM configuracion c
       JOIN vehiculo v ON v.id = c.vehiculo_id
       JOIN marca m ON m.id = v.marca_id
       JOIN categoria cat ON cat.id = v.categoria_id
      WHERE c.usuario_id = $1
      ORDER BY c.actualizado_en DESC`,
    [usuarioId]
  );
  return rows;
}

async function findRawById(id) {
  const { rows } = await query(
    `SELECT id,
            usuario_id AS "usuarioId",
            vehiculo_id AS "vehiculoId",
            nombre_diseno AS "nombreDiseno",
            accesorios_activos AS "accesoriosActivos",
            creado_en AS "creadoEn",
            actualizado_en AS "actualizadoEn"
       FROM configuracion
      WHERE id = $1
      LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function findDetail(id) {
  const { rows } = await query(
    `SELECT
        c.id,
        c.nombre_diseno AS "nombreDiseno",
        c.accesorios_activos AS "accesoriosActivos",
        c.creado_en AS "creadoEn",
        c.actualizado_en AS "actualizadoEn",
        v.id AS "vehiculoId",
        v.modelo,
        v.anio,
        v.descripcion,
        v.imagen_portada AS "imagenPortada",
        v.estado AS "vehiculoEstado",
        m.nombre AS "marcaNombre",
        cat.nombre AS "categoriaNombre",
        mo.ruta_archivo AS "rutaArchivo"
       FROM configuracion c
       JOIN vehiculo v ON v.id = c.vehiculo_id
       JOIN marca m ON m.id = v.marca_id
       JOIN categoria cat ON cat.id = v.categoria_id
       LEFT JOIN modelo_3d mo ON mo.vehiculo_id = v.id
      WHERE c.id = $1
      LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function findDetalles(configuracionId) {
  const { rows } = await query(
    `SELECT
        d.componente_id AS "componenteId",
        co.nombre_malla AS "nombreMalla",
        co.etiqueta_visible AS "etiquetaVisible",
        d.color_id AS "colorId",
        col.nombre AS "colorNombre",
        col.codigo_hex AS "colorHex",
        d.acabado_id AS "acabadoId",
        ac.nombre AS "acabadoNombre",
        ac.roughness,
        ac.metalness,
        ac.clearcoat
       FROM detalle_configuracion d
       JOIN componente co ON co.id = d.componente_id
       JOIN color col ON col.id = d.color_id
       JOIN acabado ac ON ac.id = d.acabado_id
      WHERE d.configuracion_id = $1
      ORDER BY co.id`,
    [configuracionId]
  );
  return rows.map((row) => ({
    ...row,
    roughness: Number(row.roughness),
    metalness: Number(row.metalness),
    clearcoat: Number(row.clearcoat)
  }));
}

async function create(client, { id, usuarioId, vehiculoId, nombreDiseno, accesoriosActivos }) {
  await client.query(
    `INSERT INTO configuracion (id, usuario_id, vehiculo_id, nombre_diseno, accesorios_activos)
     VALUES ($1, $2, $3, $4, $5::jsonb)`,
    [id, usuarioId, vehiculoId, nombreDiseno, JSON.stringify(accesoriosActivos)]
  );
}

async function updateMeta(client, id, { nombreDiseno, accesoriosActivos }) {
  await client.query(
    `UPDATE configuracion
        SET nombre_diseno = COALESCE($2, nombre_diseno),
            accesorios_activos = COALESCE($3::jsonb, accesorios_activos),
            actualizado_en = NOW()
      WHERE id = $1`,
    [id, nombreDiseno ?? null, accesoriosActivos ? JSON.stringify(accesoriosActivos) : null]
  );
}

async function replaceDetalles(client, configuracionId, detalles) {
  await client.query('DELETE FROM detalle_configuracion WHERE configuracion_id = $1', [
    configuracionId
  ]);
  for (const detalle of detalles) {
    await client.query(
      `INSERT INTO detalle_configuracion (configuracion_id, componente_id, color_id, acabado_id)
       VALUES ($1, $2, $3, $4)`,
      [configuracionId, detalle.componenteId, detalle.colorId, detalle.acabadoId]
    );
  }
}

async function remove(id) {
  await query('DELETE FROM configuracion WHERE id = $1', [id]);
}

async function findComponentesByIds(ids) {
  const { rows } = await query(
    `SELECT id, vehiculo_id AS "vehiculoId", nombre_malla AS "nombreMalla", editable
       FROM componente
      WHERE id = ANY($1::int[])`,
    [ids]
  );
  return rows;
}

async function findColoresByIds(ids) {
  const { rows } = await query(
    `SELECT id, nombre, codigo_hex AS "codigoHex", activo
       FROM color
      WHERE id = ANY($1::int[])`,
    [ids]
  );
  return rows;
}

async function findAcabadosByIds(ids) {
  const { rows } = await query('SELECT id, nombre FROM acabado WHERE id = ANY($1::int[])', [ids]);
  return rows;
}

async function findCompatibles(vehiculoId, accesorioIds) {
  const { rows } = await query(
    `SELECT cp.accesorio_id AS "accesorioId"
       FROM compatibilidad cp
       JOIN accesorio a ON a.id = cp.accesorio_id
      WHERE cp.vehiculo_id = $1
        AND cp.accesorio_id = ANY($2::int[])
        AND a.activo = TRUE`,
    [vehiculoId, accesorioIds]
  );
  return rows;
}

module.exports = {
  listByUsuario,
  findRawById,
  findDetail,
  findDetalles,
  create,
  updateMeta,
  replaceDetalles,
  remove,
  findComponentesByIds,
  findColoresByIds,
  findAcabadosByIds,
  findCompatibles
};
