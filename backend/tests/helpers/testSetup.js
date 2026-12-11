const { startEmbeddedPostgres } = require('../../scripts/embeddedPostgres');

/**
 * Levanta una instancia PostgreSQL embebida aislada, aplica migraciones y seeds,
 * y devuelve un cliente supertest apuntando a la app Express real.
 */
async function createTestContext(port) {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'motostudio-secreto-pruebas-2026';
  process.env.JWT_EXPIRES_IN = '1h';

  const pg = await startEmbeddedPostgres({
    port,
    databaseName: 'motostudio_test',
    seed: true,
    persistent: false
  });

  process.env.DATABASE_URL = pg.connectionString;

  // La app se requiere DESPUÉS de fijar DATABASE_URL para que el Pool use la BD de prueba.
  const app = require('../../src/app');
  const { pool } = require('../../src/config/db');
  const request = require('supertest');

  return {
    pg,
    pool,
    api: request(app),
    async close() {
      await pool.end().catch(() => {});
      await pg.stop();
    }
  };
}

let contadorRegistro = 0;

async function registrarUsuario(api, { nombre = 'Usuario Prueba', correo, contrasena = 'Clave123*' } = {}) {
  contadorRegistro += 1;
  const email = correo || `prueba${Date.now()}-${contadorRegistro}@motostudio.test`;
  const respuesta = await api.post('/api/auth/register').send({ nombre, correo: email, contrasena });
  if (respuesta.status !== 201) {
    throw new Error(`No se pudo registrar el usuario de prueba: ${JSON.stringify(respuesta.body)}`);
  }
  return respuesta.body.data;
}

async function login(api, correo, contrasena) {
  const respuesta = await api.post('/api/auth/login').send({ correo, contrasena });
  if (respuesta.status !== 200) {
    throw new Error(`Login fallido: ${JSON.stringify(respuesta.body)}`);
  }
  return respuesta.body.data;
}

const auth = (token) => ({ Authorization: `Bearer ${token}` });

module.exports = { createTestContext, registrarUsuario, login, auth };
