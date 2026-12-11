const { query } = require('../config/db');

/* ------------------------------- Marcas ---------------------------------- */
async function listMarcas() {
  const { rows } = await query(
    `SELECT m.id,
            m.nombre,
            m.activo,
            (SELECT COUNT(*)::int FROM vehiculo v WHERE v.marca_id = m.id) AS "totalVehiculos"
       FROM marca m
      ORDER BY m.nombre`
  );
  return rows;
}

async function createMarca({ nombre }) {
  const { rows } = await query(
    'INSERT INTO marca (nombre) VALUES ($1) RETURNING id, nombre, activo',
    [nombre]
  );
  return rows[0];
}

async function updateMarca(id, { nombre, activo }) {
  const { rows } = await query(
    `UPDATE marca
        SET nombre = COALESCE($2, nombre),
            activo = COALESCE($3, activo)
      WHERE id = $1
      RETURNING id, nombre, activo`,
    [id, nombre ?? null, activo ?? null]
  );
  return rows[0] || null;
}

/* ----------------------------- Categorías -------------------------------- */
async function listCategorias() {
  const { rows } = await query(
    `SELECT c.id,
            c.nombre,
            c.activo,
            (SELECT COUNT(*)::int FROM vehiculo v WHERE v.categoria_id = c.id) AS "totalVehiculos"
       FROM categoria c
      ORDER BY c.nombre`
  );
  return rows;
}

async function createCategoria({ nombre }) {
  const { rows } = await query(
    'INSERT INTO categoria (nombre) VALUES ($1) RETURNING id, nombre, activo',
    [nombre]
  );
  return rows[0];
}

async function updateCategoria(id, { nombre, activo }) {
  const { rows } = await query(
    `UPDATE categoria
        SET nombre = COALESCE($2, nombre),
            activo = COALESCE($3, activo)
      WHERE id = $1
      RETURNING id, nombre, activo`,
    [id, nombre ?? null, activo ?? null]
  );
  return rows[0] || null;
}

/* -------------------------------- Colores -------------------------------- */
async function listColores() {
  const { rows } = await query(
    `SELECT id, nombre, codigo_hex AS "codigoHex", activo
       FROM color
      ORDER BY nombre`
  );
  return rows;
}

async function createColor({ nombre, codigoHex }) {
  const { rows } = await query(
    `INSERT INTO color (nombre, codigo_hex)
     VALUES ($1, $2)
     RETURNING id, nombre, codigo_hex AS "codigoHex", activo`,
    [nombre, codigoHex]
  );
  return rows[0];
}

async function updateColor(id, { nombre, codigoHex, activo }) {
  const { rows } = await query(
    `UPDATE color
        SET nombre = COALESCE($2, nombre),
            codigo_hex = COALESCE($3, codigo_hex),
            activo = COALESCE($4, activo)
      WHERE id = $1
      RETURNING id, nombre, codigo_hex AS "codigoHex", activo`,
    [id, nombre ?? null, codigoHex ?? null, activo ?? null]
  );
  return rows[0] || null;
}

/* ------------------------------- Acabados -------------------------------- */
async function listAcabados() {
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

async function createAcabado({ nombre, roughness, metalness, clearcoat }) {
  const { rows } = await query(
    `INSERT INTO acabado (nombre, roughness, metalness, clearcoat)
     VALUES ($1, $2, $3, $4)
     RETURNING id, nombre, roughness, metalness, clearcoat`,
    [nombre, roughness, metalness, clearcoat]
  );
  return rows[0];
}

async function updateAcabado(id, { nombre, roughness, metalness, clearcoat }) {
  const { rows } = await query(
    `UPDATE acabado
        SET nombre = COALESCE($2, nombre),
            roughness = COALESCE($3, roughness),
            metalness = COALESCE($4, metalness),
            clearcoat = COALESCE($5, clearcoat)
      WHERE id = $1
      RETURNING id, nombre, roughness, metalness, clearcoat`,
    [id, nombre ?? null, roughness ?? null, metalness ?? null, clearcoat ?? null]
  );
  return rows[0] || null;
}

async function deleteAcabado(id) {
  const { rowCount } = await query('DELETE FROM acabado WHERE id = $1', [id]);
  return rowCount > 0;
}

/* ------------------------------ Vehículos -------------------------------- */
async function listVehiculos() {
  const { rows } = await query(
    `SELECT
        v.id,
        v.modelo,
        v.anio,
        v.descripcion,
        v.imagen_portada AS "imagenPortada",
        v.estado,
        v.creado_en AS "creadoEn",
        v.marca_id AS "marcaId",
        m.nombre AS "marcaNombre",
        v.categoria_id AS "categoriaId",
        c.nombre AS "categoriaNombre",
        mo.ruta_archivo AS "rutaArchivo",
        mo.tamano_bytes AS "tamanoBytes",
        mo.actualizado_en AS "modeloActualizadoEn",
        (SELECT COUNT(*)::int FROM componente co WHERE co.vehiculo_id = v.id) AS "totalComponentes",
        (SELECT COUNT(*)::int FROM configuracion cf WHERE cf.vehiculo_id = v.id) AS "totalDisenos"
       FROM vehiculo v
       JOIN marca m ON m.id = v.marca_id
       JOIN categoria c ON c.id = v.categoria_id
       LEFT JOIN modelo_3d mo ON mo.vehiculo_id = v.id
      ORDER BY v.id`
  );
  return rows;
}

async function findVehiculoById(id) {
  const { rows } = await query(
    `SELECT
        v.id, v.modelo, v.anio, v.descripcion,
        v.imagen_portada AS "imagenPortada", v.estado,
        v.marca_id AS "marcaId", m.nombre AS "marcaNombre",
        v.categoria_id AS "categoriaId", c.nombre AS "categoriaNombre",
        mo.ruta_archivo AS "rutaArchivo"
       FROM vehiculo v
       JOIN marca m ON m.id = v.marca_id
       JOIN categoria c ON c.id = v.categoria_id
       LEFT JOIN modelo_3d mo ON mo.vehiculo_id = v.id
      WHERE v.id = $1
      LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function createVehiculo({ marcaId, categoriaId, modelo, anio, descripcion, imagenPortada }) {
  const { rows } = await query(
    `INSERT INTO vehiculo (marca_id, categoria_id, modelo, anio, descripcion, imagen_portada)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [marcaId, categoriaId, modelo, anio, descripcion, imagenPortada]
  );
  return rows[0];
}

async function updateVehiculo(id, { marcaId, categoriaId, modelo, anio, descripcion, imagenPortada, estado }) {
  const { rows } = await query(
    `UPDATE vehiculo
        SET marca_id = COALESCE($2, marca_id),
            categoria_id = COALESCE($3, categoria_id),
            modelo = COALESCE($4, modelo),
            anio = COALESCE($5, anio),
            descripcion = COALESCE($6, descripcion),
            imagen_portada = COALESCE($7, imagen_portada),
            estado = COALESCE($8, estado)
      WHERE id = $1
      RETURNING id, estado`,
    [
      id,
      marcaId ?? null,
      categoriaId ?? null,
      modelo ?? null,
      anio ?? null,
      descripcion ?? null,
      imagenPortada ?? null,
      estado ?? null
    ]
  );
  return rows[0] || null;
}

async function setVehiculoEstado(id, estado) {
  const { rows } = await query(
    'UPDATE vehiculo SET estado = $2 WHERE id = $1 RETURNING id, modelo, estado',
    [id, estado]
  );
  return rows[0] || null;
}

/* ------------------------------ Componentes ------------------------------- */
async function listComponentes(vehiculoId) {
  const { rows } = await query(
    `SELECT co.id,
            co.vehiculo_id AS "vehiculoId",
            co.nombre_malla AS "nombreMalla",
            co.etiqueta_visible AS "etiquetaVisible",
            co.editable,
            co.color_base_hex AS "colorBaseHex",
            co.acabado_base_id AS "acabadoBaseId",
            ac.nombre AS "acabadoBaseNombre"
       FROM componente co
       JOIN acabado ac ON ac.id = co.acabado_base_id
      WHERE ($1::int IS NULL OR co.vehiculo_id = $1)
      ORDER BY co.vehiculo_id, co.id`,
    [vehiculoId ?? null]
  );
  return rows;
}

async function createComponente({ vehiculoId, nombreMalla, etiquetaVisible, editable, colorBaseHex, acabadoBaseId }) {
  const { rows } = await query(
    `INSERT INTO componente
        (vehiculo_id, nombre_malla, etiqueta_visible, editable, color_base_hex, acabado_base_id)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [vehiculoId, nombreMalla, etiquetaVisible, editable, colorBaseHex, acabadoBaseId]
  );
  return rows[0];
}

async function updateComponente(id, { nombreMalla, etiquetaVisible, editable, colorBaseHex, acabadoBaseId }) {
  const { rows } = await query(
    `UPDATE componente
        SET nombre_malla = COALESCE($2, nombre_malla),
            etiqueta_visible = COALESCE($3, etiqueta_visible),
            editable = COALESCE($4, editable),
            color_base_hex = COALESCE($5, color_base_hex),
            acabado_base_id = COALESCE($6, acabado_base_id)
      WHERE id = $1
      RETURNING id`,
    [id, nombreMalla ?? null, etiquetaVisible ?? null, editable ?? null, colorBaseHex ?? null, acabadoBaseId ?? null]
  );
  return rows[0] || null;
}

async function deleteComponente(id) {
  const { rowCount } = await query('DELETE FROM componente WHERE id = $1', [id]);
  return rowCount > 0;
}

/* ------------------------------- Accesorios ------------------------------- */
async function listAccesorios() {
  const { rows } = await query(
    `SELECT a.id,
            a.nombre,
            a.tipo,
            a.descripcion,
            a.nombre_malla_3d AS "nombreMalla3d",
            a.activo,
            COALESCE(
              json_agg(cp.vehiculo_id ORDER BY cp.vehiculo_id)
                FILTER (WHERE cp.vehiculo_id IS NOT NULL),
              '[]'
            ) AS "vehiculoIds"
       FROM accesorio a
       LEFT JOIN compatibilidad cp ON cp.accesorio_id = a.id
      GROUP BY a.id
      ORDER BY a.nombre`
  );
  return rows;
}

async function createAccesorio({ nombre, tipo, descripcion, nombreMalla3d }) {
  const { rows } = await query(
    `INSERT INTO accesorio (nombre, tipo, descripcion, nombre_malla_3d)
     VALUES ($1, $2, $3, $4)
     RETURNING id, nombre, tipo, descripcion, nombre_malla_3d AS "nombreMalla3d", activo`,
    [nombre, tipo, descripcion, nombreMalla3d]
  );
  return rows[0];
}

async function updateAccesorio(id, { nombre, tipo, descripcion, nombreMalla3d, activo }) {
  const { rows } = await query(
    `UPDATE accesorio
        SET nombre = COALESCE($2, nombre),
            tipo = COALESCE($3, tipo),
            descripcion = COALESCE($4, descripcion),
            nombre_malla_3d = COALESCE($5, nombre_malla_3d),
            activo = COALESCE($6, activo)
      WHERE id = $1
      RETURNING id, nombre, tipo, descripcion, nombre_malla_3d AS "nombreMalla3d", activo`,
    [id, nombre ?? null, tipo ?? null, descripcion ?? null, nombreMalla3d ?? null, activo ?? null]
  );
  return rows[0] || null;
}

/* ----------------------------- Compatibilidad ----------------------------- */
async function listCompatibilidad(vehiculoId) {
  const { rows } = await query(
    `SELECT cp.id,
            cp.vehiculo_id AS "vehiculoId",
            cp.accesorio_id AS "accesorioId",
            a.nombre AS "accesorioNombre",
            a.tipo AS "accesorioTipo",
            a.nombre_malla_3d AS "nombreMalla3d",
            a.activo AS "accesorioActivo"
       FROM compatibilidad cp
       JOIN accesorio a ON a.id = cp.accesorio_id
      WHERE ($1::int IS NULL OR cp.vehiculo_id = $1)
      ORDER BY cp.vehiculo_id, a.nombre`,
    [vehiculoId ?? null]
  );
  return rows;
}

async function addCompatibilidad(vehiculoId, accesorioId) {
  const { rows } = await query(
    `INSERT INTO compatibilidad (vehiculo_id, accesorio_id)
     VALUES ($1, $2)
     RETURNING id, vehiculo_id AS "vehiculoId", accesorio_id AS "accesorioId"`,
    [vehiculoId, accesorioId]
  );
  return rows[0];
}

async function removeCompatibilidad(id) {
  const { rowCount } = await query('DELETE FROM compatibilidad WHERE id = $1', [id]);
  return rowCount > 0;
}

/* -------------------------------- Modelo 3D ------------------------------- */
async function findModelo3d(vehiculoId) {
  const { rows } = await query(
    `SELECT id, vehiculo_id AS "vehiculoId", ruta_archivo AS "rutaArchivo",
            formato, tamano_bytes AS "tamanoBytes", actualizado_en AS "actualizadoEn"
       FROM modelo_3d
      WHERE vehiculo_id = $1
      LIMIT 1`,
    [vehiculoId]
  );
  return rows[0] || null;
}

async function upsertModelo3d(vehiculoId, { rutaArchivo, tamanoBytes }) {
  const { rows } = await query(
    `INSERT INTO modelo_3d (vehiculo_id, ruta_archivo, formato, tamano_bytes, actualizado_en)
     VALUES ($1, $2, 'glb', $3, NOW())
     ON CONFLICT (vehiculo_id)
     DO UPDATE SET ruta_archivo = EXCLUDED.ruta_archivo,
                   formato = 'glb',
                   tamano_bytes = EXCLUDED.tamano_bytes,
                   actualizado_en = NOW()
     RETURNING id, vehiculo_id AS "vehiculoId", ruta_archivo AS "rutaArchivo",
               formato, tamano_bytes AS "tamanoBytes", actualizado_en AS "actualizadoEn"`,
    [vehiculoId, rutaArchivo, tamanoBytes]
  );
  return rows[0];
}

/* -------------------------------- Resumen --------------------------------- */
async function resumen() {
  const { rows } = await query(
    `SELECT
       (SELECT COUNT(*)::int FROM vehiculo) AS vehiculos,
       (SELECT COUNT(*)::int FROM vehiculo WHERE estado = 'activo') AS "vehiculosActivos",
       (SELECT COUNT(*)::int FROM marca) AS marcas,
       (SELECT COUNT(*)::int FROM categoria) AS categorias,
       (SELECT COUNT(*)::int FROM componente) AS componentes,
       (SELECT COUNT(*)::int FROM accesorio) AS accesorios,
       (SELECT COUNT(*)::int FROM configuracion) AS configuraciones,
       (SELECT COUNT(*)::int FROM usuario) AS usuarios`
  );
  return rows[0];
}

module.exports = {
  listMarcas,
  createMarca,
  updateMarca,
  listCategorias,
  createCategoria,
  updateCategoria,
  listColores,
  createColor,
  updateColor,
  listAcabados,
  createAcabado,
  updateAcabado,
  deleteAcabado,
  listVehiculos,
  findVehiculoById,
  createVehiculo,
  updateVehiculo,
  setVehiculoEstado,
  listComponentes,
  createComponente,
  updateComponente,
  deleteComponente,
  listAccesorios,
  createAccesorio,
  updateAccesorio,
  listCompatibilidad,
  addCompatibilidad,
  removeCompatibilidad,
  findModelo3d,
  upsertModelo3d,
  resumen
};
