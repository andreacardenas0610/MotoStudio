const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const { createTestContext, registrarUsuario, auth } = require('./helpers/testSetup');

const PUERTO = 55472;
let ctx;
let usuarioA;
let usuarioB;
let base;
let disenoId;

before(async () => {
  ctx = await createTestContext(PUERTO);
  usuarioA = await registrarUsuario(ctx.api, { nombre: 'Autora Diseño', correo: 'autora@motostudio.test' });
  usuarioB = await registrarUsuario(ctx.api, { nombre: 'Otro Usuario', correo: 'intruso@motostudio.test' });

  const [tanque, bloqueada, editableV3, color, acabado] = await Promise.all([
    ctx.pool.query("SELECT id FROM componente WHERE vehiculo_id = 1 AND nombre_malla = 'tanque'"),
    ctx.pool.query("SELECT id FROM componente WHERE vehiculo_id = 1 AND nombre_malla = 'llanta_delantera'"),
    ctx.pool.query('SELECT id FROM componente WHERE vehiculo_id = 3 AND editable = TRUE ORDER BY id LIMIT 1'),
    ctx.pool.query('SELECT id FROM color WHERE activo = TRUE ORDER BY id LIMIT 1'),
    ctx.pool.query('SELECT id FROM acabado ORDER BY id LIMIT 1')
  ]);

  base = {
    tanque: tanque.rows[0].id,
    bloqueada: bloqueada.rows[0].id,
    editableV3: editableV3.rows[0].id,
    color: color.rows[0].id,
    acabado: acabado.rows[0].id
  };
});

after(async () => {
  await ctx?.close();
});

test('las configuraciones exigen autenticación', async () => {
  const respuesta = await ctx.api.get('/api/configuraciones');
  assert.equal(respuesta.status, 401);
});

test('crea un diseño propio válido con pieza editable y accesorio compatible', async () => {
  const respuesta = await ctx.api
    .post('/api/configuraciones')
    .set(auth(usuarioA.token))
    .send({
      vehiculoId: 1,
      nombreDiseno: 'Diseño A',
      accesoriosActivos: [1],
      detalles: [{ componenteId: base.tanque, colorId: base.color, acabadoId: base.acabado }]
    });

  assert.equal(respuesta.status, 201, JSON.stringify(respuesta.body));
  assert.equal(respuesta.body.data.nombreDiseno, 'Diseño A');
  assert.deepEqual(respuesta.body.data.accesoriosActivos, [1]);
  assert.equal(respuesta.body.data.detalles.length, 1);
  assert.ok(respuesta.body.data.modelo3dUrl);
  disenoId = respuesta.body.data.id;

  const lista = await ctx.api.get('/api/configuraciones').set(auth(usuarioA.token));
  assert.equal(lista.status, 200);
  assert.equal(lista.body.data.length, 1);
  assert.equal(lista.body.data[0].totalPiezas, 1);
  assert.equal(lista.body.data[0].totalAccesorios, 1);
  assert.deepEqual(lista.body.data[0].accesoriosActivos, [1]);
});

test('aísla los diseños: otro usuario no puede listarlos, leerlos, editarlos ni borrarlos', async () => {
  const listaB = await ctx.api.get('/api/configuraciones').set(auth(usuarioB.token));
  assert.equal(listaB.status, 200);
  assert.equal(listaB.body.data.length, 0);

  const lectura = await ctx.api
    .get(`/api/configuraciones/${disenoId}`)
    .set(auth(usuarioB.token));
  assert.equal(lectura.status, 403);

  const edicion = await ctx.api
    .put(`/api/configuraciones/${disenoId}`)
    .set(auth(usuarioB.token))
    .send({ nombreDiseno: 'Intento ajeno' });
  assert.equal(edicion.status, 403);

  const borrado = await ctx.api
    .delete(`/api/configuraciones/${disenoId}`)
    .set(auth(usuarioB.token));
  assert.equal(borrado.status, 403);
});

test('rechaza accesorios incompatibles con la motocicleta', async () => {
  const respuesta = await ctx.api
    .post('/api/configuraciones')
    .set(auth(usuarioA.token))
    .send({
      vehiculoId: 1,
      nombreDiseno: 'Accesorio incompatible',
      accesoriosActivos: [4],
      detalles: [{ componenteId: base.tanque, colorId: base.color, acabadoId: base.acabado }]
    });

  assert.equal(respuesta.status, 422);
  assert.ok(respuesta.body.errors.some((error) => /no es compatible/i.test(error)));
});

test('rechaza piezas bloqueadas (editable = false)', async () => {
  await ctx.pool.query('UPDATE componente SET editable = FALSE WHERE id = $1', [base.bloqueada]);
  try {
    const respuesta = await ctx.api
      .post('/api/configuraciones')
      .set(auth(usuarioA.token))
      .send({
        vehiculoId: 1,
        nombreDiseno: 'Pieza bloqueada',
        accesoriosActivos: [],
        detalles: [{ componenteId: base.bloqueada, colorId: base.color, acabadoId: base.acabado }]
      });

    assert.equal(respuesta.status, 422);
    assert.ok(respuesta.body.errors.some((error) => /bloqueada/i.test(error)));
  } finally {
    await ctx.pool.query('UPDATE componente SET editable = TRUE WHERE id = $1', [base.bloqueada]);
  }
});

test('rechaza guardar diseños sobre motocicletas inactivas', async () => {
  const respuesta = await ctx.api
    .post('/api/configuraciones')
    .set(auth(usuarioA.token))
    .send({
      vehiculoId: 3,
      nombreDiseno: 'Moto inactiva',
      accesoriosActivos: [],
      detalles: [{ componenteId: base.editableV3, colorId: base.color, acabadoId: base.acabado }]
    });

  assert.equal(respuesta.status, 422);
  assert.match(respuesta.body.message, /inactiva/i);
});

test('el propietario puede renombrar, releer y eliminar su diseño', async () => {
  const nombre = await ctx.api
    .put(`/api/configuraciones/${disenoId}`)
    .set(auth(usuarioA.token))
    .send({ nombreDiseno: 'Diseño renombrado' });
  assert.equal(nombre.status, 200);
  assert.equal(nombre.body.data.nombreDiseno, 'Diseño renombrado');

  const lectura = await ctx.api
    .get(`/api/configuraciones/${disenoId}`)
    .set(auth(usuarioA.token));
  assert.equal(lectura.status, 200);
  assert.equal(lectura.body.data.nombreDiseno, 'Diseño renombrado');

  const borrado = await ctx.api
    .delete(`/api/configuraciones/${disenoId}`)
    .set(auth(usuarioA.token));
  assert.equal(borrado.status, 200);

  const inexistente = await ctx.api
    .get(`/api/configuraciones/${disenoId}`)
    .set(auth(usuarioA.token));
  assert.equal(inexistente.status, 404);
});

test('el catálogo público solo expone motos activas con modelo 3D', async () => {
  const respuesta = await ctx.api.get('/api/vehiculos');
  assert.equal(respuesta.status, 200);
  const ids = respuesta.body.data.vehiculos.map((vehiculo) => vehiculo.id);
  assert.ok(ids.includes(1) && ids.includes(2), 'incluye las motos sembradas con modelo');
  assert.ok(!ids.includes(3), 'excluye la moto inactiva');
  assert.ok(ids.length >= 8, 'la ampliación del catálogo está sembrada');
  assert.ok(
    respuesta.body.data.vehiculos.every(
      (vehiculo) => vehiculo.modelo3d && vehiculo.modelo3d.url
    )
  );
  const categorias = respuesta.body.data.vehiculos.map((vehiculo) => vehiculo.categoria.nombre);
  assert.ok(categorias.includes('Deportiva'));
  assert.ok(categorias.includes('Cruiser'));
});

test('el detalle del vehículo expone todas las piezas como editables', async () => {
  const respuesta = await ctx.api.get('/api/vehiculos/1');
  assert.equal(respuesta.status, 200);
  const { componentes, accesorios, colores, acabados } = respuesta.body.data;
  assert.ok(componentes.length > 0);
  assert.ok(componentes.every((componente) => componente.editable));
  assert.deepEqual(accesorios.map((accesorio) => accesorio.id).sort((a, b) => a - b), [1, 2, 3, 6, 7, 8]);
  assert.ok(colores.length >= 8);
  assert.ok(acabados.length >= 3);
});
