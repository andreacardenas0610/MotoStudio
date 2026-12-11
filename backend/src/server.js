const app = require('./app');
const { env } = require('./config/env');
const { pool } = require('./config/db');

async function start() {
  try {
    await pool.query('SELECT 1');
    console.log('[db] Conexión con PostgreSQL establecida.');
  } catch (error) {
    console.warn('[db] No fue posible conectar con PostgreSQL:', error.message);
    console.warn('[db] Revisa DATABASE_URL y que el servidor PostgreSQL esté activo.');
  }

  const server = app.listen(env.port, () => {
    console.log(`[server] MotoStudio API escuchando en http://localhost:${env.port}`);
    console.log(`[server] Entorno: ${env.nodeEnv}`);
  });

  const shutdown = async (signal) => {
    console.log(`[server] ${signal} recibido, cerrando servidor...`);
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start();
