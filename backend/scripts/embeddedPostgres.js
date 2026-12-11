/**
 * Utilidades para levantar PostgreSQL embebido (binarios oficiales) en pruebas
 * y entornos locales sin instalar un servicio del sistema.
 */
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

const ROOT = path.resolve(__dirname, '../..');
const MIGRATION = path.join(ROOT, 'database/migrations/001_init_schema.sql');
const SEED = path.join(ROOT, 'database/seeds/001_seed_master_data.sql');

let activeInstance = null;

async function applySqlFile(connectionString, filePath) {
  const client = new Client({ connectionString });
  await client.connect();
  try {
    const sql = fs.readFileSync(filePath, 'utf8');
    await client.query(sql);
  } finally {
    await client.end();
  }
}

async function startEmbeddedPostgres({
  port = 55432,
  databaseName = 'motostudio',
  dataDir,
  persistent = false,
  seed = true,
  log = false
} = {}) {
  if (activeInstance) {
    throw new Error('Ya hay una instancia embebida activa en este proceso.');
  }
  const dir = dataDir || path.resolve(ROOT, 'backend/.tmp/pgdata', `db-${port}`);
  if (!persistent) fs.rmSync(dir, { recursive: true, force: true });

  const { default: EmbeddedPostgres } = await import('embedded-postgres');
  const instance = new EmbeddedPostgres({
    databaseDir: dir,
    user: 'postgres',
    password: 'postgres',
    port,
    persistent,
    onLog: log ? (message) => console.log('[embedded-pg]', message) : () => {},
    onError: (error) => {
      const message = error instanceof Error ? error.message : String(error);
      if (!message.includes('already exists')) console.error('[embedded-pg]', message);
    }
  });

  await instance.initialise();
  await instance.start();
  try {
    await instance.createDatabase(databaseName);
  } catch (error) {
    if (!String(error.message || error).includes('already exists')) throw error;
  }

  const connectionString = `postgresql://postgres:postgres@localhost:${port}/${databaseName}`;
  await applySqlFile(connectionString, MIGRATION);
  if (seed) await applySqlFile(connectionString, SEED);
  activeInstance = instance;

  return {
    instance,
    connectionString,
    port,
    async stop() {
      activeInstance = null;
      await instance.stop();
    }
  };
}

module.exports = { startEmbeddedPostgres, MIGRATION, SEED, ROOT };
