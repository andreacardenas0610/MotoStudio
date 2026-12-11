const { Pool } = require('pg');
const { env } = require('./env');

const pool = new Pool({
  connectionString: env.databaseUrl,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 8000
});

pool.on('error', (error) => {
  console.error('[db] Error inesperado en cliente inactivo:', error.message);
});

async function query(text, params = []) {
  return pool.query(text, params);
}

/**
 * Ejecuta una función dentro de una transacción SQL. Si la función lanza una
 * excepción se hace ROLLBACK para no dejar configuraciones a medio guardar.
 */
async function withTransaction(callback) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      console.error('[db] Falló el ROLLBACK:', rollbackError.message);
    }
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { pool, query, withTransaction };
