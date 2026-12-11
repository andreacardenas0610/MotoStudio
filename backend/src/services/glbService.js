const fs = require('fs/promises');
const path = require('path');
const { modelsDir, ensureStorageDirectories } = require('../config/storage');
const { AppError } = require('../middlewares/errorHandler');

const GLB_MAGIC = 0x46546c67; // "glTF" en little-endian
const CHUNK_JSON = 0x4e4f534a; // "JSON"
const CHUNK_BIN = 0x004e4942; // "BIN\0"

/**
 * Valida la cabecera binaria de un archivo .glb, su versión, longitud declarada,
 * el chunk JSON y que el documento glTF contenga mallas utilizables.
 */
function validateGlbBuffer(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 20) {
    throw new AppError(422, 'El archivo no es un GLB válido (es demasiado pequeño).');
  }
  if (buffer.readUInt32LE(0) !== GLB_MAGIC) {
    throw new AppError(422, 'El archivo no tiene la firma binaria glTF ("glTF").');
  }
  const version = buffer.readUInt32LE(4);
  if (version !== 2) {
    throw new AppError(422, `Versión GLB no soportada (${version}). Se requiere versión 2.`);
  }
  const declaredLength = buffer.readUInt32LE(8);
  if (declaredLength !== buffer.length) {
    throw new AppError(422, 'La longitud declarada en la cabecera GLB no coincide con el archivo.');
  }

  let offset = 12;
  let json = null;
  let hasBin = false;

  while (offset + 8 <= buffer.length) {
    const chunkLength = buffer.readUInt32LE(offset);
    const chunkType = buffer.readUInt32LE(offset + 4);
    const dataStart = offset + 8;
    const dataEnd = dataStart + chunkLength;

    if (dataEnd > buffer.length) {
      throw new AppError(422, 'El archivo GLB contiene un chunk truncado o corrupto.');
    }

    if (chunkType === CHUNK_JSON) {
      try {
        json = JSON.parse(buffer.toString('utf8', dataStart, dataEnd).replace(/\u0000+$/g, '').trim());
      } catch (error) {
        throw new AppError(422, 'El chunk JSON del GLB no es un JSON válido.');
      }
    } else if (chunkType === CHUNK_BIN) {
      hasBin = true;
    } else if (json === null) {
      throw new AppError(422, 'El primer chunk del GLB debe ser JSON.');
    }

    offset = dataEnd;
    if (offset % 4 !== 0) offset += 4 - (offset % 4);
  }

  if (!json) {
    throw new AppError(422, 'El GLB no contiene la definición JSON de la escena.');
  }
  if (!json.asset || String(json.asset.version || '') !== '2.0') {
    throw new AppError(422, 'El GLB no declara un asset glTF 2.0.');
  }
  if (!Array.isArray(json.meshes) || json.meshes.length === 0) {
    throw new AppError(422, 'El GLB no contiene mallas identificables.');
  }
  for (const mesh of json.meshes) {
    if (!Array.isArray(mesh.primitives) || mesh.primitives.length === 0) {
      throw new AppError(422, 'El GLB contiene mallas sin geometría (primitivas vacías).');
    }
  }
  if (!Array.isArray(json.nodes) || !json.nodes.some((node) => node.mesh !== undefined && node.name)) {
    throw new AppError(
      422,
      'El GLB debe incluir nodos con nombre para poder mapear los componentes de la motocicleta.'
    );
  }

  return {
    version,
    meshCount: json.meshes.length,
    nodeCount: json.nodes.length,
    hasBin,
    generator: json.asset.generator || null
  };
}

function safeRandomSuffix() {
  return `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
}

/**
 * Guarda el buffer validado en storage/models y devuelve la ruta relativa
 * que se persiste en la tabla modelo_3d.
 */
async function saveModelFile(vehiculoId, buffer) {
  ensureStorageDirectories();
  const filename = `vehiculo-${vehiculoId}-${safeRandomSuffix()}.glb`;
  const absolutePath = path.join(modelsDir, filename);
  await fs.writeFile(absolutePath, buffer);
  return `models/${filename}`;
}

async function removeModelFile(rutaArchivo) {
  if (!rutaArchivo) return;
  const absolutePath = path.resolve(modelsDirParent(), rutaArchivo);
  const normalizedModels = path.resolve(modelsDir);
  if (!absolutePath.startsWith(normalizedModels + path.sep) || !absolutePath.endsWith('.glb')) {
    return;
  }
  try {
    await fs.unlink(absolutePath);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.error('[storage] No se pudo eliminar el modelo anterior:', error.message);
    }
  }
}

function modelsDirParent() {
  return path.dirname(modelsDir);
}

module.exports = { validateGlbBuffer, saveModelFile, removeModelFile };
