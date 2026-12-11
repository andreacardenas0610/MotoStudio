const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { createTestContext, registrarUsuario, login, auth } = require('./helpers/testSetup');

const PUERTO = 55473;
const MODELO_SEED = path.resolve(__dirname, '../storage/models/motostudio_naked.glb');

let ctx;
let admin;
let usuario;
let ids;
let vehiculoPruebaId;
let archivoSubido;

before(async () => {
  ctx = await createTestContext(PUERTO);
  admin = await login(ctx.api, 'admin@motostudio.com', 'Admin123*');
  usuario = await registrarUsuario(ctx.api, {
    nombre: 'Usuario Sin Permisos',
    correo: 'normal@motostudio.test'
  });

  const [marca, categoria, tanque, color, acabado] = await Promise.all([
    ctx.pool.query('SELECT id FROM marca ORDER BY id LIMIT 1'),
    ctx.pool.query('SELECT id FROM categoria ORDER BY id LIMIT 1'),
    ctx.pool.query("SELECT id FROM componente WHERE vehiculo_id = 1 AND nombre_malla = 'tanque'"),
    ctx.pool.query('SELECT id FROM color WHERE activo ORDER BY id LIMIT 1'),
    ctx.pool.query('SELECT id FROM acabado ORDER BY id LIMIT 1')
  ]);

  ids = {
    marca: marca.rows[0].id,
    categoria: categoria.rows[0].id,
    tanque: tanque.rows[0].id,
    color: color.rows[0].id,
    acabado: acabado.rows[0].id
  };
});

after(async () => {
  if (archivoSubido) {
    await fs
      .rm(path.resolve(__dirname, '../storage', archivoSubido), { force: true })
      .catch(() => {});
  }
  await ctx?.close();
});

test('protege las rutas administrativas por sesión y rol', async () => {
  const anonimo = await ctx.api.get('/api/admin/resumen');
  assert.equal(anonimo.status, 401);

  const sinRol = await ctx.api.get('/api/admin/resumen').set(auth(usuario.token));
  assert.equal(sinRol.status, 403);

  const permitido = await ctx.api.get('/api/admin/resumen').set(auth(admin.token));
  assert.equal(permitido.status, 200);
  assert.ok(permitido.body.data.vehiculos >= 3);
  assert.ok(permitido.body.data.usuarios >= 2);
});

test('permite CRUD de marcas y desactiva lógicamente', async () => {
  const creada = await ctx.api
    .post('/api/admin/marcas')
    .set(auth(admin.token))
    .send({ nombre: 'Marca de Prueba' });
  assert.equal(creada.status, 201);
  const marcaId = creada.body.data.id;

  const renombrada = await ctx.api
    .put(`/api/admin/marcas/${marcaId}`)
    .set(auth(admin.token))
    .send({ nombre: 'Marca Renombrada' });
  assert.equal(renombrada.status, 200);
  assert.equal(renombrada.body.data.nombre, 'Marca Renombrada');

  const desactivada = await ctx.api
    .delete(`/api/admin/marcas/${marcaId}`)
    .set(auth(admin.token));
  assert.equal(desactivada.status, 200);
  assert.equal(desactivada.body.data.activo, false);

  const sinPermiso = await ctx.api
    .post('/api/admin/marcas')
    .set(auth(usuario.token))
    .send({ nombre: 'No permitida' });
  assert.equal(sinPermiso.status, 403);
});

test('crea una motocicleta de prueba para validar la subida de modelos 3D', async () => {
  const respuesta = await ctx.api
    .post('/api/admin/vehiculos')
    .set(auth(admin.token))
    .send({
      marcaId: ids.marca,
      categoriaId: ids.categoria,
      modelo: 'Moto de Prueba GLB',
      anio: 2026,
      descripcion: 'Vehículo temporal generado por la suite de pruebas.'
    });

  assert.equal(respuesta.status, 201, JSON.stringify(respuesta.body));
  vehiculoPruebaId = respuesta.body.data.id;
  assert.ok(vehiculoPruebaId);
});

test('rechaza archivos con extensión inválida, corruptos o faltantes', async () => {
  const extension = await ctx.api
    .post(`/api/admin/modelos3d/${vehiculoPruebaId}`)
    .set(auth(admin.token))
    .attach('modelo', Buffer.from('contenido'), 'modelo.txt');
  assert.equal(extension.status, 400);

  const corrupto = await ctx.api
    .post(`/api/admin/modelos3d/${vehiculoPruebaId}`)
    .set(auth(admin.token))
    .attach('modelo', Buffer.alloc(64, 0), 'corrupto.glb');
  assert.equal(corrupto.status, 422);

  const faltante = await ctx.api
    .post(`/api/admin/modelos3d/${vehiculoPruebaId}`)
    .set(auth(admin.token));
  assert.equal(faltante.status, 400);
});

test('valida la firma glTF, guarda el archivo y lo sirve estáticamente', async () => {
  const modelo = await fs.readFile(MODELO_SEED);
  const respuesta = await ctx.api
    .post(`/api/admin/modelos3d/${vehiculoPruebaId}`)
    .set(auth(admin.token))
    .attach('modelo', modelo, 'modelo-valido.glb');

  assert.equal(respuesta.status, 201, JSON.stringify(respuesta.body));
  assert.ok(respuesta.body.data.validacion.meshCount > 0);
  assert.ok(respuesta.body.data.validacion.nodeCount > 0);
  assert.equal(respuesta.body.data.validacion.version, 2);
  archivoSubido = respuesta.body.data.rutaArchivo;
  assert.match(archivoSubido, /^models\/vehiculo-\d+-.+\.glb$/);

  const descarga = await ctx.api.get(`/storage/${archivoSubido}`);
  assert.equal(descarga.status, 200);
  assert.ok(Number(descarga.headers['content-length']) > 20);
  assert.equal(descarga.headers['access-control-allow-origin'], '*');

  // El rechazo por rol ocurre antes de leer el archivo: un cuerpo pequeño basta
  // y evita que el cliente siga escribiendo cuando el servidor ya respondió 403.
  const sinRol = await ctx.api
    .post(`/api/admin/modelos3d/${vehiculoPruebaId}`)
    .set(auth(usuario.token))
    .attach('modelo', Buffer.alloc(64), 'otro.glb');
  assert.equal(sinRol.status, 403);
});

test('activa y desactiva motocicletas sin eliminar sus datos', async () => {
  const desactivar = await ctx.api
    .patch(`/api/admin/vehiculos/${vehiculoPruebaId}/estado`)
    .set(auth(admin.token))
    .send({ estado: 'inactivo' });
  assert.equal(desactivar.status, 200);
  assert.equal(desactivar.body.data.estado, 'inactivo');

  const catalogoOculto = await ctx.api.get('/api/vehiculos');
  assert.ok(
    !catalogoOculto.body.data.vehiculos.some((vehiculo) => vehiculo.id === vehiculoPruebaId)
  );

  const activar = await ctx.api
    .patch(`/api/admin/vehiculos/${vehiculoPruebaId}/estado`)
    .set(auth(admin.token))
    .send({ estado: 'activo' });
  assert.equal(activar.status, 200);

  const catalogoVisible = await ctx.api.get('/api/vehiculos');
  assert.ok(
    catalogoVisible.body.data.vehiculos.some((vehiculo) => vehiculo.id === vehiculoPruebaId)
  );
});

test('administra accesorios y compatibilidades que la API de diseños respeta', async () => {
  const accesorio = await ctx.api
    .post('/api/admin/accesorios')
    .set(auth(admin.token))
    .send({
      nombre: 'Accesorio de Prueba',
      tipo: 'Test',
      descripcion: 'Accesorio temporal de la suite.',
      nombreMalla3d: 'accesorio_prueba'
    });
  assert.equal(accesorio.status, 201);
  const accesorioId = accesorio.body.data.id;

  const regla = await ctx.api
    .post('/api/admin/compatibilidad')
    .set(auth(admin.token))
    .send({ vehiculoId: 1, accesorioId });
  assert.equal(regla.status, 201);

  const disenoValido = await ctx.api
    .post('/api/configuraciones')
    .set(auth(usuario.token))
    .send({
      vehiculoId: 1,
      nombreDiseno: 'Con accesorio admin',
      accesoriosActivos: [accesorioId],
      detalles: [{ componenteId: ids.tanque, colorId: ids.color, acabadoId: ids.acabado }]
    });
  assert.equal(disenoValido.status, 201, JSON.stringify(disenoValido.body));

  const quitar = await ctx.api
    .delete(`/api/admin/compatibilidad/${regla.body.data.id}`)
    .set(auth(admin.token));
  assert.equal(quitar.status, 200);

  const disenoInvalido = await ctx.api
    .post('/api/configuraciones')
    .set(auth(usuario.token))
    .send({
      vehiculoId: 1,
      nombreDiseno: 'Sin compatibilidad',
      accesoriosActivos: [accesorioId],
      detalles: [{ componenteId: ids.tanque, colorId: ids.color, acabadoId: ids.acabado }]
    });
  assert.equal(disenoInvalido.status, 422);

  const desactivar = await ctx.api
    .delete(`/api/admin/accesorios/${accesorioId}`)
    .set(auth(admin.token));
  assert.equal(desactivar.status, 200);
  assert.equal(desactivar.body.data.activo, false);
});
