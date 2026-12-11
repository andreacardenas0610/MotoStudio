const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { validateGlbBuffer } = require('../src/services/glbService');

function buildGlb({
  version = 2,
  assetVersion = '2.0',
  meshes = [{ primitives: [{ attributes: { POSITION: 0 } }] }],
  nodes = [{ name: 'tanque', mesh: 0 }],
  jsonText = null
} = {}) {
  const documento =
    jsonText ??
    JSON.stringify({
      asset: { version: assetVersion, generator: 'motostudio-test' },
      scene: 0,
      scenes: [{ nodes: [0] }],
      nodes,
      meshes
    });

  let json = Buffer.from(documento, 'utf8');
  while (json.length % 4 !== 0) json = Buffer.concat([json, Buffer.from(' ')]);

  const total = 12 + 8 + json.length;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(version, 4);
  header.writeUInt32LE(total, 8);

  const chunk = Buffer.alloc(8);
  chunk.writeUInt32LE(json.length, 0);
  chunk.writeUInt32LE(0x4e4f534a, 4);

  return Buffer.concat([header, chunk, json]);
}

const esError422 = (error) => {
  assert.equal(error.status, 422);
  return true;
};

test('acepta un GLB 2.0 mínimo con mallas y nodos nombrados', () => {
  const resumen = validateGlbBuffer(buildGlb());
  assert.equal(resumen.version, 2);
  assert.equal(resumen.meshCount, 1);
  assert.equal(resumen.nodeCount, 1);
  assert.equal(resumen.hasBin, false);
  assert.equal(resumen.generator, 'motostudio-test');
});

test('rechaza archivos sin la firma binaria glTF', () => {
  const buffer = buildGlb();
  buffer.writeUInt32LE(0x00000000, 0);
  assert.throws(() => validateGlbBuffer(buffer), esError422);
});

test('rechaza versiones distintas de 2', () => {
  assert.throws(() => validateGlbBuffer(buildGlb({ version: 1 })), esError422);
});

test('rechaza longitudes declaradas que no coinciden con el archivo', () => {
  const buffer = buildGlb();
  buffer.writeUInt32LE(buffer.length - 8, 8);
  assert.throws(() => validateGlbBuffer(buffer), esError422);
});

test('rechaza archivos demasiado pequeños o sin chunk JSON', () => {
  assert.throws(() => validateGlbBuffer(Buffer.alloc(8, 0)), esError422);

  const sinJson = Buffer.alloc(24);
  sinJson.writeUInt32LE(0x46546c67, 0);
  sinJson.writeUInt32LE(2, 4);
  sinJson.writeUInt32LE(24, 8);
  assert.throws(() => validateGlbBuffer(sinJson), esError422);
});

test('rechaza un chunk JSON corrupto o un asset distinto de 2.0', () => {
  assert.throws(() => validateGlbBuffer(buildGlb({ jsonText: '{glb-roto' })), esError422);
  assert.throws(() => validateGlbBuffer(buildGlb({ assetVersion: '1.0' })), esError422);
});

test('rechaza GLB sin mallas, con primitivas vacías o sin nodos nombrados', () => {
  assert.throws(() => validateGlbBuffer(buildGlb({ meshes: [] })), esError422);
  assert.throws(() => validateGlbBuffer(buildGlb({ meshes: [{ primitives: [] }] })), esError422);
  assert.throws(() => validateGlbBuffer(buildGlb({ nodes: [{ mesh: 0 }] })), esError422);
});

test('valida el modelo real generado para MotoStudio', () => {
  for (const nombre of [
    'motostudio_naked.glb',
    'motostudio_sport.glb',
    'motostudio_turismo.glb',
    'motostudio_adventure.glb',
    'motostudio_cruiser.glb',
    'motostudio_enduro.glb'
  ]) {
    const ruta = path.resolve(__dirname, `../storage/models/${nombre}`);
    if (!fs.existsSync(ruta)) continue;
    const resumen = validateGlbBuffer(fs.readFileSync(ruta));
    assert.equal(resumen.version, 2, nombre);
    assert.ok(resumen.meshCount >= 15, nombre);
    assert.ok(resumen.nodeCount >= 15, nombre);
    assert.equal(resumen.hasBin, true, nombre);
  }
});
