const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const { createTestContext, registrarUsuario, auth } = require('./helpers/testSetup');

const PUERTO = 55474;
let ctx;
let usuario;

before(async () => {
  ctx = await createTestContext(PUERTO);
  usuario = await registrarUsuario(ctx.api, { nombre: 'Autora Color', correo: 'color@motostudio.test' });
});

after(async () => {
  await ctx?.close();
});

test('crea un color personalizado normalizando el hexadecimal', async () => {
  const respuesta = await ctx.api.post('/api/colores').send({ codigoHex: '#1a2b3c' });

  assert.equal(respuesta.status, 200, JSON.stringify(respuesta.body));
  assert.equal(respuesta.body.data.codigoHex, '#1A2B3C');
  assert.match(respuesta.body.data.nombre, /^Personalizado #1A2B3C$/);
  assert.ok(Number.isInteger(respuesta.body.data.id));
});

test('reutiliza el mismo registro al repetir el color', async () => {
  const primero = await ctx.api.post('/api/colores').send({ codigoHex: '#445566' });
  const segundo = await ctx.api.post('/api/colores').send({ codigoHex: '#445566' });

  assert.equal(primero.status, 200);
  assert.equal(segundo.status, 200);
  assert.equal(segundo.body.data.id, primero.body.data.id);
});

test('reutiliza un color de la paleta oficial si coincide el hexadecimal', async () => {
  const respuesta = await ctx.api.post('/api/colores').send({ codigoHex: '#d7263d' });

  assert.equal(respuesta.status, 200);
  assert.equal(respuesta.body.data.nombre, 'Rojo Racing');
  assert.equal(respuesta.body.data.codigoHex, '#D7263D');
});

test('rechaza hexadecimales inválidos', async () => {
  for (const codigoHex of ['rojo', '#12345', '#GGGGGG', '']) {
    const respuesta = await ctx.api.post('/api/colores').send({ codigoHex });
    assert.equal(respuesta.status, 422, `esperaba 422 para "${codigoHex}"`);
  }
});

test('un color personalizado se puede usar al guardar un diseño', async () => {
  const color = await ctx.api.post('/api/colores').send({ codigoHex: '#00AAFF' });
  const tanque = await ctx.pool.query(
    "SELECT id FROM componente WHERE vehiculo_id = 1 AND nombre_malla = 'tanque'"
  );
  const acabado = await ctx.pool.query('SELECT id FROM acabado ORDER BY id LIMIT 1');

  const respuesta = await ctx.api
    .post('/api/configuraciones')
    .set(auth(usuario.token))
    .send({
      vehiculoId: 1,
      nombreDiseno: 'Diseño con color libre',
      accesoriosActivos: [],
      detalles: [
        {
          componenteId: tanque.rows[0].id,
          colorId: color.body.data.id,
          acabadoId: acabado.rows[0].id
        }
      ]
    });

  assert.equal(respuesta.status, 201, JSON.stringify(respuesta.body));
  assert.equal(respuesta.body.data.detalles[0].colorHex, '#00AAFF');

  const detalle = await ctx.api.get('/api/vehiculos/1');
  assert.ok(
    detalle.body.data.colores.some((item) => item.codigoHex === '#00AAFF'),
    'el color personalizado queda disponible en el detalle del vehículo'
  );
});
