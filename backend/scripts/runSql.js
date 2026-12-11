/**
 * Ejecuta un archivo .sql completo sobre la base indicada por DATABASE_URL.
 * Uso: node scripts/runSql.js ../database/migrations/001_init_schema.sql
 */
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

async function main() {
  const sqlFile = process.argv[2];
  if (!sqlFile) {
    console.error('Uso: node scripts/runSql.js <ruta-al-archivo.sql>');
    process.exit(1);
  }

  const absolutePath = path.resolve(process.cwd(), sqlFile);
  const sql = fs.readFileSync(absolutePath, 'utf8');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  try {
    await pool.query(sql);
    console.log(`[db] Ejecutado correctamente: ${path.basename(absolutePath)}`);
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error('[db] Error ejecutando SQL:', error.message);
  process.exit(1);
});
