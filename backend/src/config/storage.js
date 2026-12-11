const fs = require('fs');
const path = require('path');
const { env } = require('./env');

const modelsDir = path.join(env.storageDir, 'models');
const rendersDir = path.join(env.storageDir, 'renders');
const tempDir = path.join(env.storageDir, 'temp');

function ensureStorageDirectories() {
  for (const dir of [env.storageDir, modelsDir, rendersDir, tempDir]) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

/**
 * Construye una URL pública absoluta para un archivo guardado en /storage.
 */
function buildStorageUrl(req, rutaArchivo) {
  if (!rutaArchivo) return null;
  const relative = String(rutaArchivo).replace(/^\/+/, '');
  const base = env.publicBaseUrl
    ? env.publicBaseUrl.replace(/\/+$/, '')
    : `${req.protocol}://${req.get('host')}`;
  return `${base}/storage/${relative}`;
}

module.exports = {
  modelsDir,
  rendersDir,
  tempDir,
  ensureStorageDirectories,
  buildStorageUrl
};
