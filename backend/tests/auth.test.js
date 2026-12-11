const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const { createTestContext, login } = require('./helpers/testSetup');

const PUERTO = 55471;
let ctx;

before(async () => {
  ctx = await createTestContext(PUERTO);
});

after(async () => {
  await ctx?.close();
});

test('registro rechaza datos inválidos y contraseñas débiles', async () => {
  const sinCampos = await ctx.api.post('/api/auth/register').send({});
  assert.equal(sinCampos.status, 422);
  assert.equal(sinCampos.body.ok, false);

  const debil = await ctx.api
    .post('/api/auth/register')
    .send({ nombre: 'Ana', correo: 'ana@motostudio.test', contrasena: 'corta' });
  assert.equal(debil.status, 422);
  assert.ok(debil.body.errors.some((error) => /contraseña/i.test(error)));
});

test('registro exitoso guarda hash bcrypt y devuelve token con rol Usuario', async () => {
  const respuesta = await ctx.api.post('/api/auth/register').send({
    nombre: 'Dayana Prueba',
    correo: 'dayana@motostudio.test',
    contrasena: 'Segura123*'
  });

  assert.equal(respuesta.status, 201);
  assert.equal(respuesta.body.ok, true);
  assert.ok(respuesta.body.data.token);
  assert.equal(respuesta.body.data.usuario.rol, 'Usuario');
  assert.equal(respuesta.body.data.usuario.correo, 'dayana@motostudio.test');

  const { rows } = await ctx.pool.query(
    'SELECT contrasena_hash FROM usuario WHERE correo = $1',
    ['dayana@motostudio.test']
  );
  assert.equal(rows.length, 1);
  assert.match(rows[0].contrasena_hash, /^\$2[aby]\$/);
  assert.ok(!rows[0].contrasena_hash.includes('Segura123*'));
});

test('no permite duplicar correos registrados', async () => {
  const duplicado = await ctx.api.post('/api/auth/register').send({
    nombre: 'Otra Dayana',
    correo: 'dayana@motostudio.test',
    contrasena: 'Segura123*'
  });
  assert.equal(duplicado.status, 409);
  assert.match(duplicado.body.message, /existe/i);
});

test('login rechaza credenciales inválidas con mensaje genérico', async () => {
  const incorrecta = await ctx.api.post('/api/auth/login').send({
    correo: 'dayana@motostudio.test',
    contrasena: 'NoEsLaClave1'
  });
  assert.equal(incorrecta.status, 401);
  assert.match(incorrecta.body.message, /incorrectos/i);

  const inexistente = await ctx.api.post('/api/auth/login').send({
    correo: 'nadie@motostudio.test',
    contrasena: 'Clave123*'
  });
  assert.equal(inexistente.status, 401);
  assert.equal(inexistente.body.message, incorrecta.body.message);
});

test('login correcto y /me requieren token válido', async () => {
  const sesion = await login(ctx.api, 'dayana@motostudio.test', 'Segura123*');
  assert.ok(sesion.token);

  const perfil = await ctx.api.get('/api/auth/me').set('Authorization', `Bearer ${sesion.token}`);
  assert.equal(perfil.status, 200);
  assert.equal(perfil.body.data.correo, 'dayana@motostudio.test');

  const anonimo = await ctx.api.get('/api/auth/me');
  assert.equal(anonimo.status, 401);
});

test('recuperación de contraseña emite token, lo invalida al usarlo y permite el nuevo login', async () => {
  const solicitud = await ctx.api
    .post('/api/auth/recover')
    .send({ correo: 'demo@motostudio.com' });
  assert.equal(solicitud.status, 200);
  const token = solicitud.body.data.tokenRecuperacion;
  assert.ok(token);

  const cambio = await ctx.api
    .post('/api/auth/recover')
    .send({ token, nuevaContrasena: 'NuevaClave456*' });
  assert.equal(cambio.status, 200);
  assert.equal(cambio.body.data.restablecida, true);

  const reutilizado = await ctx.api
    .post('/api/auth/recover')
    .send({ token, nuevaContrasena: 'OtraClave789*' });
  assert.equal(reutilizado.status, 422);

  const loginNuevo = await ctx.api
    .post('/api/auth/login')
    .send({ correo: 'demo@motostudio.com', contrasena: 'NuevaClave456*' });
  assert.equal(loginNuevo.status, 200);
});

test('logout exige sesión activa y responde correctamente', async () => {
  const sesion = await login(ctx.api, 'admin@motostudio.com', 'Admin123*');
  const logout = await ctx.api
    .post('/api/auth/logout')
    .set('Authorization', `Bearer ${sesion.token}`);
  assert.equal(logout.status, 200);

  const anonimo = await ctx.api.post('/api/auth/logout');
  assert.equal(anonimo.status, 401);
});
