/**
 * Levanta PostgreSQL embebido con el esquema y los seeds de MotoStudio y lo
 * mantiene activo hasta que se detenga el proceso (Ctrl+C).
 *
 * Uso: node scripts/startEmbeddedDb.js [puerto]
 */
const { startEmbeddedPostgres } = require('./embeddedPostgres');

(async () => {
  const port = Number(process.argv[2]) || 55432;
  console.log(`[embedded-pg] Iniciando PostgreSQL 17 en el puerto ${port}...`);
  const context = await startEmbeddedPostgres({
    port,
    databaseName: 'motostudio',
    persistent: false,
    seed: true,
    log: false
  });

  console.log('[embedded-pg] Base de datos "motostudio" lista.');
  console.log(`[embedded-pg] DATABASE_URL=${context.connectionString}`);
  console.log('[embedded-pg] Presiona Ctrl+C para detener la base.');

  const shutdown = async () => {
    console.log('\n[embedded-pg] Deteniendo...');
    await context.stop();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
})().catch((error) => {
  console.error('[embedded-pg] Error:', error);
  process.exit(1);
});
