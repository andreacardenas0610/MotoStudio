/**
 * Generador de modelos GLB procedurales de MotoStudio.
 *
 * Geometría procedural construida con THREE.Shape/ExtrudeGeometry,
 * LatheGeometry, TubeGeometry, curvas Bézier/CatmullRom e InstancedMesh.
 * El serializador propio conserva UV, normales, materiales PBR y nombres de
 * componente.nombre_malla / accesorio.nombre_malla_3d sin descargar recursos.
 *
 * Uso: npm run models:generate
 */
const fs = require('fs');
const path = require('path');
let THREE;

/* ------------------------------ Matemática 4x4 ----------------------------- */
const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

function multiply(a, b) {
  const out = new Array(16).fill(0);
  for (let col = 0; col < 4; col += 1) {
    for (let row = 0; row < 4; row += 1) {
      let sum = 0;
      for (let k = 0; k < 4; k += 1) {
        sum += a[k * 4 + row] * b[col * 4 + k];
      }
      out[col * 4 + row] = sum;
    }
  }
  return out;
}

const translation = (x, y, z) => {
  const m = identity();
  m[12] = x;
  m[13] = y;
  m[14] = z;
  return m;
};

function rotationX(angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const m = identity();
  m[5] = c; m[6] = s; m[9] = -s; m[10] = c;
  return m;
}
function rotationY(angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const m = identity();
  m[0] = c; m[2] = -s; m[8] = s; m[10] = c;
  return m;
}
function rotationZ(angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const m = identity();
  m[0] = c; m[1] = s; m[4] = -s; m[5] = c;
  return m;
}

function compose(position = [0, 0, 0], rotation = [0, 0, 0]) {
  return multiply(
    translation(position[0], position[1], position[2]),
    multiply(rotationZ(rotation[2]), multiply(rotationY(rotation[1]), rotationX(rotation[0])))
  );
}

function transformPoint(m, [x, y, z]) {
  return [
    m[0] * x + m[4] * y + m[8] * z + m[12],
    m[1] * x + m[5] * y + m[9] * z + m[13],
    m[2] * x + m[6] * y + m[10] * z + m[14]
  ];
}

function transformNormal(m, [x, y, z]) {
  const nx = m[0] * x + m[4] * y + m[8] * z;
  const ny = m[1] * x + m[5] * y + m[9] * z;
  const nz = m[2] * x + m[6] * y + m[10] * z;
  const len = Math.hypot(nx, ny, nz) || 1;
  return [nx / len, ny / len, nz / len];
}

/* ------------------- Primitivas facetadas (triángulos) --------------------- */

/** Convierte una sopa de triángulos en geometría con normales planas por cara. */
function flatMesh(triangles) {
  const positions = [];
  const normals = [];
  const indices = [];
  triangles.forEach((tri, i) => {
    const [a, b, c] = tri;
    const ux = b[0] - a[0]; const uy = b[1] - a[1]; const uz = b[2] - a[2];
    const vx = c[0] - a[0]; const vy = c[1] - a[1]; const vz = c[2] - a[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    const base = i * 3;
    positions.push(...a, ...b, ...c);
    normals.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    indices.push(base, base + 1, base + 2);
  });
  return { positions, normals, indices };
}

const quadTris = (tris, a, b, c, d) => {
  tris.push([a, b, c], [a, c, d]);
};

/**
 * Loft de anillos poligonales a lo largo de Z. Cada estación define
 * { z, x, y, w, h }; el anillo es una superelipse (exponent < 1 = lados
 * más rectos) con una cresta superior opcional (peak). Todo son triángulos.
 */
function loftGeometry(stations, { sides = 12, exponent = 1, peak = 0, caps = true, smooth = false } = {}) {
  const rings = stations.map((st) => {
    const pts = [];
    for (let i = 0; i < sides; i += 1) {
      const a = (i / sides) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const px = Math.sign(c) * Math.pow(Math.abs(c), exponent);
      const py = Math.sign(s) * Math.pow(Math.abs(s), exponent);
      const y = st.y + py * st.h + (peak > 0 ? peak * Math.max(0, py) * st.h : 0);
      pts.push([(st.x || 0) + px * st.w, y, st.z]);
    }
    return pts;
  });

  if (smooth) {
    const positions = [];
    const uvs = [];
    const indices = [];
    rings.forEach((ring, r) => {
      ring.forEach((point, i) => {
        positions.push(...point);
        uvs.push(i / sides, r / Math.max(1, rings.length - 1));
      });
    });
    for (let r = 0; r < rings.length - 1; r += 1) {
      for (let i = 0; i < sides; i += 1) {
        const j = (i + 1) % sides;
        const a = r * sides + i;
        const b = r * sides + j;
        const c = (r + 1) * sides + j;
        const d = (r + 1) * sides + i;
        indices.push(a, b, c, a, c, d);
      }
    }
    if (caps) {
      const addCap = (r, reverse) => {
        const st = stations[r];
        const center = positions.length / 3;
        positions.push(st.x || 0, st.y, st.z);
        uvs.push(0.5, r / Math.max(1, rings.length - 1));
        for (let i = 0; i < sides; i += 1) {
          const a = r * sides + i;
          const b = r * sides + ((i + 1) % sides);
          indices.push(...(reverse ? [center, b, a] : [center, a, b]));
        }
      };
      addCap(0, true);
      addCap(rings.length - 1, false);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return fromThreeGeometry(geometry);
  }

  const tris = [];
  for (let r = 0; r < rings.length - 1; r += 1) {
    for (let i = 0; i < sides; i += 1) {
      const j = (i + 1) % sides;
      quadTris(tris, rings[r][i], rings[r][j], rings[r + 1][j], rings[r + 1][i]);
    }
  }
  if (caps) {
    const cap = (ring, st, reverse) => {
      const center = [st.x || 0, st.y, st.z];
      for (let i = 0; i < sides; i += 1) {
        const j = (i + 1) % sides;
        tris.push(reverse ? [center, ring[j], ring[i]] : [center, ring[i], ring[j]]);
      }
    };
    cap(rings[0], stations[0], true);
    cap(rings[rings.length - 1], stations[stations.length - 1], false);
  }
  return flatMesh(tris);
}

function fromThreeGeometry(geometry, normalizeUV = false) {
  if (!geometry.attributes.normal) geometry.computeVertexNormals();
  const position = geometry.attributes.position;
  const normal = geometry.attributes.normal;
  let uv = geometry.attributes.uv;

  if (normalizeUV) {
    geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    const sx = Math.max(1e-6, box.max.x - box.min.x);
    const sy = Math.max(1e-6, box.max.y - box.min.y);
    const normalized = new Float32Array(position.count * 2);
    for (let i = 0; i < position.count; i += 1) {
      normalized[i * 2] = (position.getX(i) - box.min.x) / sx;
      normalized[i * 2 + 1] = (position.getY(i) - box.min.y) / sy;
    }
    geometry.setAttribute('uv', new THREE.BufferAttribute(normalized, 2));
    uv = geometry.attributes.uv;
  }

  const indices = geometry.index
    ? Array.from(geometry.index.array)
    : Array.from({ length: position.count }, (_, i) => i);
  return {
    positions: Array.from(position.array),
    normals: Array.from(normal.array),
    uvs: uv ? Array.from(uv.array) : null,
    indices
  };
}

function roundedRectShape(width, height, radius) {
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);
  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

function extrudedShape(shape, depth, bevel = 0.004, curveSegments = 10) {
  const safeBevel = Math.max(0, Math.min(bevel, depth * 0.24));
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.001, depth - safeBevel * 2),
    steps: 1,
    curveSegments,
    bevelEnabled: safeBevel > 0,
    bevelThickness: safeBevel,
    bevelSize: safeBevel,
    bevelSegments: 3
  });
  geometry.translate(0, 0, -(depth - safeBevel * 2) / 2);
  return fromThreeGeometry(geometry, true);
}

function bevelBoxGeometry(width, height, depth, bevel = 0.01) {
  return extrudedShape(roundedRectShape(width - bevel * 2, height - bevel * 2, bevel * 1.5), depth, bevel, 5);
}

function extrudeGeometry(points, depth) {
  const shape = new THREE.Shape();
  points.forEach(([x, y], index) => (index === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
  shape.closePath();
  return extrudedShape(shape, depth, Math.min(0.005, depth * 0.2), 8);
}

/**
 * Lámina curva en el plano YZ alrededor del eje X (ángulo 0 = arriba).
 * Sirve para guardabarros que abrazan la rueda y para cúpulas.
 */
function arcShellGeometry({ radius, width, thickness, from, to, segments = 24, widthFn }) {
  const tris = [];
  const pt = (angle, r, x) => [x, Math.cos(angle) * r, Math.sin(angle) * r];
  const half = (t) => ((widthFn ? widthFn(t) : 1) * width) / 2;
  for (let i = 0; i < segments; i += 1) {
    const t0 = i / segments;
    const t1 = (i + 1) / segments;
    const a0 = from + (to - from) * t0;
    const a1 = from + (to - from) * t1;
    const w0 = half(t0);
    const w1 = half(t1);
    const ri = radius;
    const ro = radius + thickness;
    quadTris(tris, pt(a0, ro, -w0), pt(a1, ro, -w1), pt(a1, ro, w1), pt(a0, ro, w0));
    quadTris(tris, pt(a0, ri, w0), pt(a1, ri, w1), pt(a1, ri, -w1), pt(a0, ri, -w0));
    quadTris(tris, pt(a0, ri, -w0), pt(a1, ri, -w1), pt(a1, ro, -w1), pt(a0, ro, -w0));
    quadTris(tris, pt(a0, ro, w0), pt(a1, ro, w1), pt(a1, ri, w1), pt(a0, ri, w0));
  }
  const cap = (angle, w, reverse) => {
    const p = [
      pt(angle, radius, -w),
      pt(angle, radius + thickness, -w),
      pt(angle, radius + thickness, w),
      pt(angle, radius, w)
    ];
    if (reverse) quadTris(tris, p[3], p[2], p[1], p[0]);
    else quadTris(tris, p[0], p[1], p[2], p[3]);
  };
  cap(from, half(0), true);
  cap(to, half(1), false);
  return flatMesh(tris);
}

/**
 * Lámina de una sola superficie para parabrisas y cúpulas: una curva
 * (z, y, w) barrida a lo ancho con un ligero abombamiento. Al no tener
 * grosor ni tapas, el cristal translúcido no apila capas que lo vuelven
 * opaco.
 */
function screenGeometry(stations, widthSegs = 6, crown = 0.015) {
  const rows = stations.map((st) => {
    const pts = [];
    for (let i = 0; i <= widthSegs; i += 1) {
      const t = (i / widthSegs) * 2 - 1;
      pts.push([t * st.w, st.y + crown * (1 - t * t), st.z]);
    }
    return pts;
  });
  const tris = [];
  for (let r = 0; r < rows.length - 1; r += 1) {
    for (let i = 0; i < widthSegs; i += 1) {
      quadTris(tris, rows[r][i], rows[r][i + 1], rows[r + 1][i + 1], rows[r + 1][i]);
    }
  }
  return flatMesh(tris);
}

/* ------------- Superficies de revolución (solo piezas circulares) ---------- */

function cylinderGeometry(radiusBottom, radiusTop, height, segments = 24) {
  const h = height / 2;
  const bevel = Math.min(height * 0.12, radiusBottom * 0.12, radiusTop * 0.12, 0.006);
  const points = [
    [0, -h],
    [Math.max(0, radiusBottom - bevel), -h],
    [radiusBottom, -h + bevel],
    [radiusTop, h - bevel],
    [Math.max(0, radiusTop - bevel), h],
    [0, h]
  ].map(([r, y]) => new THREE.Vector2(r, y));
  return fromThreeGeometry(new THREE.LatheGeometry(points, segments));
}

function torusGeometry(majorRadius, minorRadius, tubularSegments = 48, radialSegments = 14) {
  const profile = [];
  for (let i = 0; i <= radialSegments; i += 1) {
    const a = (i / radialSegments) * Math.PI * 2;
    profile.push(new THREE.Vector2(
      majorRadius + minorRadius * Math.cos(a),
      minorRadius * Math.sin(a)
    ));
  }
  const geometry = new THREE.LatheGeometry(profile, tubularSegments);
  geometry.rotateX(Math.PI / 2);
  return fromThreeGeometry(geometry);
}

function tubeGeometry(start, end, radius, segments = 10) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const curve = new THREE.CatmullRomCurve3([a, b]);
  const geometry = new THREE.TubeGeometry(
    curve,
    Math.max(2, Math.ceil(a.distanceTo(b) * 24)),
    radius,
    Math.max(6, segments),
    false
  );
  return fromThreeGeometry(geometry);
}

/**
 * Revolución de un perfil [radio, y] alrededor del eje Y con normales
 * suaves. Para silenciadores, bujes de faro y barriles de rin: piezas
 * que en la realidad son circulares.
 */
function latheGeometry(profile, segments = 28, closed = false) {
  const points = profile.map(([radius, y]) => new THREE.Vector2(Math.max(0, radius), y));
  if (closed) points.push(points[0].clone());
  return fromThreeGeometry(new THREE.LatheGeometry(points, segments));
}

/* --------------------- Geometría mecánica avanzada ------------------------- */
function curvedTubeGeometry(points, radius, tubularSegments = 48, radialSegments = 10) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return fromThreeGeometry(new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false));
}

function springGeometry(start, end, coilRadius, turns, wireRadius) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const axis = b.clone().sub(a);
  const length = axis.length();
  axis.normalize();
  const helper = Math.abs(axis.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const u = new THREE.Vector3().crossVectors(axis, helper).normalize();
  const v = new THREE.Vector3().crossVectors(axis, u).normalize();
  class HelixCurve extends THREE.Curve {
    getPoint(t, target = new THREE.Vector3()) {
      const angle = t * turns * Math.PI * 2;
      return target.copy(a)
        .addScaledVector(axis, length * t)
        .addScaledVector(u, Math.cos(angle) * coilRadius)
        .addScaledVector(v, Math.sin(angle) * coilRadius);
    }
  }
  return fromThreeGeometry(new THREE.TubeGeometry(new HelixCurve(), turns * 20, wireRadius, 8, false));
}

function brakeDiscGeometry(radius, thickness = 0.006) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, radius, 0, Math.PI * 2, false);
  const center = new THREE.Path();
  center.absarc(0, 0, radius * 0.43, 0, Math.PI * 2, true);
  shape.holes.push(center);
  for (const [count, ring, holeR, offset] of [[18, 0.79, 0.036, 0], [12, 0.61, 0.031, 0.13]]) {
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + offset;
      const hole = new THREE.Path();
      hole.absarc(Math.cos(a) * radius * ring, Math.sin(a) * radius * ring, radius * holeR, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
  }
  return extrudedShape(shape, thickness, 0.0008, 5);
}

function spokeGeometry(radius, width = 0.028) {
  const shape = new THREE.Shape();
  shape.moveTo(-width * 0.55, radius * 0.2);
  shape.bezierCurveTo(-width * 0.8, radius * 0.36, -width * 0.58, radius * 0.62, -width * 0.34, radius * 0.91);
  shape.quadraticCurveTo(0, radius * 1.02, width * 0.34, radius * 0.91);
  shape.bezierCurveTo(width * 0.58, radius * 0.62, width * 0.8, radius * 0.36, width * 0.55, radius * 0.2);
  shape.quadraticCurveTo(0, radius * 0.12, -width * 0.55, radius * 0.2);
  return extrudedShape(shape, 0.024, 0.004, 8);
}

function chainLinkParts(b, x = -0.155) {
  const outer = roundedRectShape(0.031, 0.019, 0.006);
  const inner = roundedRectShape(0.016, 0.007, 0.003);
  outer.holes.push(inner);
  const geometry = new THREE.ExtrudeGeometry(outer, {
    depth: 0.006,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.0012,
    bevelSize: 0.0012,
    bevelSegments: 2,
    curveSegments: 5
  });
  geometry.translate(0, 0, -0.003);

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(x, 0.49, -0.06),
    new THREE.Vector3(x, 0.445, -0.38),
    new THREE.Vector3(x, 0.435, -0.72),
    new THREE.Vector3(x, 0.33, -0.825),
    new THREE.Vector3(x, 0.225, -0.72),
    new THREE.Vector3(x, 0.265, -0.37),
    new THREE.Vector3(x, 0.385, -0.015)
  ], true, 'centripetal');
  const count = 64;
  const links = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial(), count);
  const matrix = new THREE.Matrix4();
  const zAxis = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i < count; i += 1) {
    const t = i / count;
    const point = curve.getPointAt(t);
    const xAxis = curve.getTangentAt(t).normalize();
    const yAxis = new THREE.Vector3().crossVectors(zAxis, xAxis).normalize();
    matrix.makeBasis(xAxis, yAxis, zAxis);
    matrix.setPosition(point);
    links.setMatrixAt(i, matrix);
  }
  links.instanceMatrix.needsUpdate = true;

  const parts = [];
  for (let i = 0; i < count; i += 1) {
    links.getMatrixAt(i, matrix);
    const instance = geometry.clone().applyMatrix4(matrix);
    parts.push(b.part(fromThreeGeometry(instance, true), 'darkmetal'));
  }
  return parts;
}

function curvedScreenGeometry(width, height, depth = 0.006) {
  const shape = new THREE.Shape();
  shape.moveTo(-width * 0.48, -height * 0.5);
  shape.bezierCurveTo(-width * 0.58, -height * 0.05, -width * 0.48, height * 0.32, -width * 0.2, height * 0.5);
  shape.bezierCurveTo(-width * 0.06, height * 0.59, width * 0.06, height * 0.59, width * 0.2, height * 0.5);
  shape.bezierCurveTo(width * 0.48, height * 0.32, width * 0.58, -height * 0.05, width * 0.48, -height * 0.5);
  shape.quadraticCurveTo(0, -height * 0.34, -width * 0.48, -height * 0.5);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 2,
    curveSegments: 16
  });
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const crown = 0.055 * Math.pow(x / (width * 0.55), 2) + 0.035 * Math.pow(y / height, 2);
    pos.setZ(i, pos.getZ(i) + crown);
  }
  geometry.computeVertexNormals();
  return fromThreeGeometry(geometry, true);
}

/* ------------------------------- Ensamblado -------------------------------- */
function createBuilder() {
  const nodes = [];

  function addNode(name, parts) {
    nodes.push({ name, parts });
  }

  function part(geometry, material, position = [0, 0, 0], rotation = [0, 0, 0]) {
    const matrix = compose(position, rotation);
    const positions = [];
    const normals = [];
    let uvs = geometry.uvs ? [...geometry.uvs] : null;
    if (!uvs) {
      uvs = [];
      let minZ = Infinity; let maxZ = -Infinity;
      let minY = Infinity; let maxY = -Infinity;
      for (let i = 0; i < geometry.positions.length; i += 3) {
        minZ = Math.min(minZ, geometry.positions[i + 2]);
        maxZ = Math.max(maxZ, geometry.positions[i + 2]);
        minY = Math.min(minY, geometry.positions[i + 1]);
        maxY = Math.max(maxY, geometry.positions[i + 1]);
      }
      const dz = Math.max(1e-6, maxZ - minZ);
      const dy = Math.max(1e-6, maxY - minY);
      for (let i = 0; i < geometry.positions.length; i += 3) {
        uvs.push((geometry.positions[i + 2] - minZ) / dz, (geometry.positions[i + 1] - minY) / dy);
      }
    }
    for (let i = 0; i < geometry.positions.length; i += 3) {
      const point = transformPoint(matrix, [
        geometry.positions[i],
        geometry.positions[i + 1],
        geometry.positions[i + 2]
      ]);
      positions.push(...point);
      const normal = transformNormal(matrix, [
        geometry.normals[i],
        geometry.normals[i + 1],
        geometry.normals[i + 2]
      ]);
      normals.push(...normal);
    }
    return { positions, normals, uvs, indices: geometry.indices, material };
  }

  return { nodes, addNode, part };
}

const WHEEL_Y = 0.33;
const FRONT_Z = 0.72;
const REAR_Z = -0.72;

/* ---------------------------------- Ruedas --------------------------------- */
/**
 * El rin (barril, radios, masa) usa el material "rim": es la pieza que de
 * verdad se pinta en una moto. Neumático, disco y corona quedan en
 * materiales no pintables.
 */
function buildWheel(b, z, isRear, { offroad = false, wire = false, sport = false } = {}) {
  const parts = [];
  const add = (geometry, material, position, rotation) =>
    parts.push(b.part(geometry, material, position, rotation));

  const width = isRear ? 0.082 : 0.061;
  const tireProfile = [
    [0.164, -width * 0.78], [0.18, -width * 0.96], [0.225, -width],
    [0.274, -width * 0.88], [0.309, -width * 0.62], [0.327, -width * 0.3],
    [0.332, 0], [0.327, width * 0.3], [0.309, width * 0.62],
    [0.274, width * 0.88], [0.225, width], [0.18, width * 0.96],
    [0.164, width * 0.78], [0.158, width * 0.55], [0.158, -width * 0.55],
    [0.164, -width * 0.78]
  ];
  add(latheGeometry(tireProfile, 80), 'rubber', [0, WHEEL_Y, z], [0, 0, Math.PI / 2]);
  for (const side of [-1, 1]) {
    add(torusGeometry(0.177, 0.0035, 64, 8), 'rubber', [side * width * 0.92, WHEEL_Y, z], [0, Math.PI / 2, 0]);
  }

  const rimHalf = isRear ? 0.061 : 0.047;
  add(latheGeometry([
    [0.158, -rimHalf], [0.181, -rimHalf], [0.186, -rimHalf * 0.8],
    [0.183, 0], [0.186, rimHalf * 0.8], [0.181, rimHalf],
    [0.158, rimHalf], [0.151, rimHalf * 0.8], [0.151, -rimHalf * 0.8]
  ], 64, true), 'rim', [0, WHEEL_Y, z], [0, 0, Math.PI / 2]);
  for (const side of [-1, 1]) {
    add(torusGeometry(0.177, 0.004, 56, 8), 'rim', [side * rimHalf * 0.94, WHEEL_Y, z], [0, Math.PI / 2, 0]);
  }
  add(latheGeometry([
    [0, -0.058], [0.035, -0.058], [0.048, -0.038], [0.052, 0],
    [0.048, 0.038], [0.035, 0.058], [0, 0.058]
  ], 40), 'rim', [0, WHEEL_Y, z], [0, 0, Math.PI / 2]);

  if (wire) {
    for (let i = 0; i < 28; i += 1) {
      const a = (i / 28) * Math.PI * 2;
      for (const side of [1, -1]) {
        const hub = [side * 0.041, WHEEL_Y + Math.cos(a) * 0.043, z + Math.sin(a) * 0.043];
        const rimA = a + side * 0.42;
        const rim = [-side * 0.025, WHEEL_Y + Math.cos(rimA) * 0.158, z + Math.sin(rimA) * 0.158];
        add(tubeGeometry(hub, rim, 0.0025, 6), 'rim');
      }
    }
  } else {
    const spokeCount = sport ? 7 : 5;
    for (let i = 0; i < spokeCount; i += 1) {
      const a = (i / spokeCount) * Math.PI * 2;
      add(spokeGeometry(0.166, sport ? 0.023 : 0.03), 'rim', [0, WHEEL_Y, z], [0, Math.PI / 2, a]);
      if (sport) {
        add(spokeGeometry(0.164, 0.012), 'rim', [0.017, WHEEL_Y, z], [0, Math.PI / 2, a + 0.11]);
      }
    }
  }

  const addBrake = (side, radius) => {
    const x = side * (isRear ? 0.066 : 0.068);
    add(brakeDiscGeometry(radius), 'steel', [x, WHEEL_Y, z], [0, Math.PI / 2, 0]);
    add(cylinderGeometry(radius * 0.47, radius * 0.47, 0.009, 32), 'darkmetal', [x, WHEEL_Y, z], [0, 0, Math.PI / 2]);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      add(cylinderGeometry(0.005, 0.005, 0.012, 10), 'chrome', [x + side * 0.003, WHEEL_Y + Math.cos(a) * radius * 0.36, z + Math.sin(a) * radius * 0.36], [0, 0, Math.PI / 2]);
    }
    const caliper = new THREE.Shape();
    caliper.moveTo(-0.035, -0.055);
    caliper.bezierCurveTo(-0.055, -0.02, -0.048, 0.05, -0.018, 0.067);
    caliper.lineTo(0.035, 0.045);
    caliper.bezierCurveTo(0.05, 0.005, 0.042, -0.045, 0.018, -0.06);
    caliper.closePath();
    add(extrudedShape(caliper, 0.047, 0.008, 8), 'darkmetal', [x + side * 0.012, WHEEL_Y + 0.073, z + 0.053], [0, Math.PI / 2, -0.28]);
    for (const dy of [-0.025, 0.025]) {
      add(cylinderGeometry(0.012, 0.012, 0.052, 16), 'metal', [x + side * 0.014, WHEEL_Y + 0.073 + dy, z + 0.055], [0, 0, Math.PI / 2]);
    }
  };
  if (!isRear && sport) {
    addBrake(-1, 0.112);
    addBrake(1, 0.112);
  } else {
    addBrake(isRear ? -1 : 1, isRear ? 0.087 : 0.108);
  }

  if (isRear) {
    const sprocket = new THREE.Shape();
    const teeth = 42;
    for (let i = 0; i < teeth * 2; i += 1) {
      const a = (i / (teeth * 2)) * Math.PI * 2;
      const r = i % 2 === 0 ? 0.112 : 0.103;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) sprocket.moveTo(px, py); else sprocket.lineTo(px, py);
    }
    sprocket.closePath();
    const center = new THREE.Path();
    center.absarc(0, 0, 0.028, 0, Math.PI * 2, true);
    sprocket.holes.push(center);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const hole = new THREE.Path();
      hole.absarc(Math.cos(a) * 0.058, Math.sin(a) * 0.058, 0.009, 0, Math.PI * 2, true);
      sprocket.holes.push(hole);
    }
    add(extrudedShape(sprocket, 0.009, 0.001, 4), 'steel', [-0.09, WHEEL_Y, z], [0, Math.PI / 2, 0]);
  }

  add(cylinderGeometry(0.012, 0.012, isRear ? 0.27 : 0.24, 16), 'steel', [0, WHEEL_Y, z], [0, 0, Math.PI / 2]);
  for (const side of [-1, 1]) {
    add(cylinderGeometry(0.019, 0.019, 0.016, 16), 'darkmetal', [side * (isRear ? 0.126 : 0.112), WHEEL_Y, z], [0, 0, Math.PI / 2]);
  }

  if (offroad) {
    const lugs = 28;
    for (let i = 0; i < lugs; i += 1) {
      const angle = (i / lugs) * Math.PI * 2;
      for (const side of [-1, 1]) {
        add(bevelBoxGeometry(0.055, 0.018, 0.036, 0.005), 'rubber',
          [side * 0.036, WHEEL_Y + Math.cos(angle) * 0.329, z + Math.sin(angle) * 0.329],
          [angle, side * 0.24, side * 0.18]);
      }
    }
  }
  return parts;
}

/* --------------------------------- Estilos --------------------------------- */
const ESTILOS = {
  naked: {
    rake: 0.42,
    barY: 1.06,
    wire: false,
    tanque: [
      { z: 0.44, y: 0.855, w: 0.05, h: 0.045 },
      { z: 0.34, y: 0.87, w: 0.115, h: 0.09 },
      { z: 0.18, y: 0.88, w: 0.175, h: 0.125 },
      { z: 0.02, y: 0.875, w: 0.18, h: 0.12 },
      { z: -0.1, y: 0.855, w: 0.13, h: 0.085 },
      { z: -0.18, y: 0.845, w: 0.07, h: 0.05 }
    ],
    tapaY: 1.0,
    asiento: [
      { z: -0.14, y: 0.865, w: 0.1, h: 0.035 },
      { z: -0.24, y: 0.875, w: 0.145, h: 0.045 },
      { z: -0.4, y: 0.885, w: 0.14, h: 0.045 },
      { z: -0.5, y: 0.91, w: 0.115, h: 0.04 },
      { z: -0.62, y: 0.93, w: 0.085, h: 0.035 },
      { z: -0.7, y: 0.935, w: 0.05, h: 0.025 }
    ]
  },
  sport: {
    rake: 0.4,
    barY: 0.9,
    wire: false,
    tanque: [
      { z: 0.42, y: 0.86, w: 0.05, h: 0.04 },
      { z: 0.3, y: 0.885, w: 0.12, h: 0.1 },
      { z: 0.12, y: 0.9, w: 0.175, h: 0.13 },
      { z: -0.04, y: 0.92, w: 0.17, h: 0.135 },
      { z: -0.14, y: 0.925, w: 0.12, h: 0.1 },
      { z: -0.2, y: 0.9, w: 0.06, h: 0.05 }
    ],
    tapaY: 1.045,
    asiento: [
      { z: -0.16, y: 0.875, w: 0.09, h: 0.03 },
      { z: -0.28, y: 0.885, w: 0.125, h: 0.04 },
      { z: -0.42, y: 0.9, w: 0.115, h: 0.035 },
      { z: -0.52, y: 0.945, w: 0.08, h: 0.03 },
      { z: -0.6, y: 0.975, w: 0.05, h: 0.022 }
    ]
  },
  turismo: {
    rake: 0.46,
    barY: 1.12,
    wire: false,
    tanque: [
      { z: 0.46, y: 0.87, w: 0.06, h: 0.05 },
      { z: 0.34, y: 0.885, w: 0.13, h: 0.1 },
      { z: 0.16, y: 0.895, w: 0.195, h: 0.145 },
      { z: -0.02, y: 0.885, w: 0.19, h: 0.135 },
      { z: -0.14, y: 0.865, w: 0.13, h: 0.09 },
      { z: -0.22, y: 0.855, w: 0.07, h: 0.05 }
    ],
    tapaY: 1.03,
    asiento: [
      { z: -0.16, y: 0.875, w: 0.11, h: 0.04 },
      { z: -0.28, y: 0.885, w: 0.165, h: 0.055 },
      { z: -0.44, y: 0.895, w: 0.16, h: 0.05 },
      { z: -0.56, y: 0.925, w: 0.14, h: 0.05 },
      { z: -0.68, y: 0.94, w: 0.1, h: 0.04 },
      { z: -0.76, y: 0.945, w: 0.06, h: 0.03 }
    ]
  },
  adventure: {
    rake: 0.47,
    barY: 1.14,
    wire: true,
    tanque: [
      { z: 0.48, y: 0.88, w: 0.06, h: 0.05 },
      { z: 0.36, y: 0.895, w: 0.125, h: 0.105 },
      { z: 0.18, y: 0.905, w: 0.18, h: 0.15 },
      { z: 0.0, y: 0.895, w: 0.175, h: 0.14 },
      { z: -0.12, y: 0.875, w: 0.125, h: 0.095 },
      { z: -0.2, y: 0.865, w: 0.07, h: 0.055 }
    ],
    tapaY: 1.05,
    asiento: [
      { z: -0.14, y: 0.895, w: 0.1, h: 0.035 },
      { z: -0.26, y: 0.905, w: 0.145, h: 0.045 },
      { z: -0.44, y: 0.915, w: 0.14, h: 0.04 },
      { z: -0.58, y: 0.925, w: 0.115, h: 0.035 },
      { z: -0.7, y: 0.93, w: 0.075, h: 0.03 }
    ]
  },
  cruiser: {
    rake: 0.52,
    barY: 1.02,
    wire: true,
    tanque: [
      { z: 0.4, y: 0.83, w: 0.045, h: 0.035 },
      { z: 0.28, y: 0.845, w: 0.11, h: 0.085 },
      { z: 0.12, y: 0.85, w: 0.165, h: 0.115 },
      { z: -0.04, y: 0.84, w: 0.15, h: 0.1 },
      { z: -0.18, y: 0.825, w: 0.095, h: 0.065 },
      { z: -0.28, y: 0.815, w: 0.045, h: 0.035 }
    ],
    tapaY: 0.955,
    asiento: [
      { z: -0.2, y: 0.8, w: 0.1, h: 0.035 },
      { z: -0.32, y: 0.795, w: 0.155, h: 0.05 },
      { z: -0.44, y: 0.805, w: 0.15, h: 0.045 },
      { z: -0.54, y: 0.835, w: 0.12, h: 0.04 },
      { z: -0.64, y: 0.86, w: 0.09, h: 0.035 }
    ]
  },
  enduro: {
    rake: 0.47,
    barY: 1.12,
    wire: true,
    tanque: [
      { z: 0.4, y: 0.9, w: 0.045, h: 0.04 },
      { z: 0.28, y: 0.91, w: 0.095, h: 0.08 },
      { z: 0.12, y: 0.915, w: 0.125, h: 0.1 },
      { z: -0.02, y: 0.905, w: 0.115, h: 0.09 },
      { z: -0.12, y: 0.895, w: 0.08, h: 0.06 }
    ],
    tapaY: 1.01,
    asiento: [
      { z: -0.06, y: 0.925, w: 0.075, h: 0.03 },
      { z: -0.2, y: 0.93, w: 0.105, h: 0.035 },
      { z: -0.4, y: 0.935, w: 0.105, h: 0.032 },
      { z: -0.58, y: 0.94, w: 0.09, h: 0.03 },
      { z: -0.7, y: 0.945, w: 0.06, h: 0.025 }
    ]
  }
};

function buildEngine(b, { sport = false, cruiser = false } = {}) {
  const parts = [];
  const crank = new THREE.Shape();
  crank.moveTo(-0.22, 0.36);
  crank.bezierCurveTo(-0.24, 0.43, -0.19, 0.54, -0.08, 0.56);
  crank.lineTo(0.15, 0.54);
  crank.bezierCurveTo(0.23, 0.5, 0.24, 0.39, 0.16, 0.33);
  crank.bezierCurveTo(0.06, 0.29, -0.13, 0.3, -0.22, 0.36);
  parts.push(b.part(extrudedShape(crank, 0.29, 0.018, 12), 'darkmetal', [0, 0, 0], [0, -Math.PI / 2, 0]));

  for (const side of [-1, 1]) {
    const coverR = side < 0 ? 0.108 : 0.092;
    parts.push(b.part(latheGeometry([
      [0, -0.016], [coverR * 0.84, -0.016], [coverR, 0],
      [coverR * 0.96, 0.018], [coverR * 0.72, 0.026], [0, 0.026]
    ], 48), 'metal', [side * 0.156, 0.435, -0.025], [0, 0, side * Math.PI / 2]));
    parts.push(b.part(torusGeometry(coverR * 0.72, 0.004, 40, 8), 'darkmetal', [side * 0.184, 0.435, -0.025], [0, Math.PI / 2, 0]));
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      parts.push(b.part(cylinderGeometry(0.0045, 0.0045, 0.012, 10), 'chrome', [side * 0.184, 0.435 + Math.cos(a) * coverR * 0.78, -0.025 + Math.sin(a) * coverR * 0.78], [0, 0, Math.PI / 2]));
    }
  }

  const cylinders = sport ? [-0.058, 0.058] : [0];
  for (const x of cylinders) {
    parts.push(b.part(bevelBoxGeometry(sport ? 0.1 : 0.2, 0.19, 0.17, 0.015), 'metal', [x, 0.615, 0.13], [0.3, 0, 0]));
    parts.push(b.part(bevelBoxGeometry(sport ? 0.105 : 0.21, 0.07, 0.16, 0.012), 'darkmetal', [x, 0.735, 0.17], [0.3, 0, 0]));
    for (let i = 0; i < 7; i += 1) {
      const t = -0.073 + i * 0.024;
      parts.push(b.part(bevelBoxGeometry(sport ? 0.112 : 0.225, 0.005, 0.19, 0.002), 'darkmetal', [x, 0.615 + t * Math.cos(0.3), 0.13 + t * Math.sin(0.3)], [0.3, 0, 0]));
    }
  }

  const radiator = roundedRectShape(0.265, 0.215, 0.018);
  parts.push(b.part(extrudedShape(radiator, 0.035, 0.005), 'darkmetal', [0, 0.61, 0.34], [0.12, 0, 0]));
  for (let i = 0; i < 15; i += 1) {
    const x = -0.112 + i * 0.016;
    parts.push(b.part(bevelBoxGeometry(0.004, 0.18, 0.009, 0.0015), 'metal', [x, 0.61, 0.362], [0.12, 0, 0]));
  }
  for (let i = 0; i < 6; i += 1) {
    const y = 0.535 + i * 0.03;
    parts.push(b.part(tubeGeometry([-0.12, y, 0.368], [0.12, y + 0.003, 0.368], 0.0025, 6), 'darkmetal'));
  }
  parts.push(b.part(curvedTubeGeometry([[-0.12, 0.67, 0.33], [-0.17, 0.69, 0.24], [-0.16, 0.58, 0.1]], 0.014, 28, 10), 'rubber'));
  parts.push(b.part(curvedTubeGeometry([[0.12, 0.55, 0.34], [0.17, 0.51, 0.26], [0.14, 0.47, 0.1]], 0.012, 28, 10), 'rubber'));

  parts.push(b.part(bevelBoxGeometry(0.2, 0.055, 0.18, 0.012), 'darkmetal', [0, 0.315, 0.015]));
  parts.push(b.part(cylinderGeometry(0.028, 0.028, 0.07, 20), 'chrome', [0, 0.5, 0.265], [Math.PI / 2 + 0.3, 0, 0]));
  if (cruiser) {
    parts.push(b.part(curvedTubeGeometry([[0.09, 0.45, 0.1], [0.12, 0.57, 0.13], [0.09, 0.73, 0.19]], 0.012, 32, 10), 'chrome'));
  }
  return parts;
}

function sportTankGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(-0.22, 0.845);
  shape.bezierCurveTo(-0.08, 0.815, 0.2, 0.805, 0.36, 0.84);
  shape.quadraticCurveTo(0.43, 0.855, 0.4, 0.91);
  shape.bezierCurveTo(0.36, 0.975, 0.24, 1.035, 0.08, 1.055);
  shape.bezierCurveTo(-0.035, 1.065, -0.16, 1.01, -0.22, 0.94);
  shape.quadraticCurveTo(-0.25, 0.89, -0.22, 0.845);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.27,
    steps: 2,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 5,
    curveSegments: 18
  });
  geometry.translate(0, 0, -0.135);
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const z = pos.getX(i);
    const y = pos.getY(i);
    const t = THREE.MathUtils.clamp((z + 0.22) / 0.65, 0, 1);
    const taper = 0.62 + 0.38 * Math.sin(t * Math.PI);
    const width = pos.getZ(i) * taper;
    const crown = y > 0.94 ? 0.014 * (1 - Math.min(1, Math.abs(width) / 0.17)) : 0;
    pos.setZ(i, width);
    pos.setY(i, y + crown);
  }
  geometry.computeVertexNormals();
  const data = fromThreeGeometry(geometry, true);
  for (let i = 0; i < data.normals.length / 3; i += 1) {
    if (data.normals[i * 3 + 2] < -0.5) data.uvs[i * 2] = 1 - data.uvs[i * 2];
  }
  return data;
}

function buildSportFairing(b) {
  const parts = [];
  const solidPaint = (part) => {
    for (let i = 0; i < part.uvs.length; i += 2) {
      part.uvs[i] = 0.985;
      part.uvs[i + 1] = 0.85;
    }
    return part;
  };
  const sideShape = (shape, side, x, material = 'paint', depth = 0.024, solid = false) => {
    const data = extrudedShape(shape, depth, 0.005, 14);
    if (solid) {
      for (let i = 0; i < data.uvs.length; i += 2) {
        data.uvs[i] = 0.985;
        data.uvs[i + 1] = 0.85;
      }
    } else if (side === 1 && data.uvs) {
      for (let i = 0; i < data.normals.length / 3; i += 1) {
        if (data.normals[i * 3 + 2] < -0.5) data.uvs[i * 2] = 1 - data.uvs[i * 2];
      }
    }
    parts.push(b.part(data, material, [side * x, 0, 0], [0, -Math.PI / 2, 0]));
  };
  const ventPath = (points) => {
    const path = new THREE.Path();
    points.forEach(([x, y], index) => (index === 0 ? path.moveTo(x, y) : path.lineTo(x, y)));
    path.closePath();
    return path;
  };

  parts.push(solidPaint(b.part(loftGeometry([
    { z: 0.77, y: 0.855, w: 0.035, h: 0.025 },
    { z: 0.71, y: 0.875, w: 0.105, h: 0.065 },
    { z: 0.62, y: 0.88, w: 0.17, h: 0.11 },
    { z: 0.5, y: 0.855, w: 0.19, h: 0.125 },
    { z: 0.39, y: 0.825, w: 0.155, h: 0.09 }
  ], { sides: 24, exponent: 0.82, smooth: true }), 'paint')));

  parts.push(b.part(curvedScreenGeometry(0.32, 0.32), 'glass', [0, 1.095, 0.535], [-0.36, 0, 0]));

  for (const side of [1, -1]) {
    const upper = new THREE.Shape();
    upper.moveTo(0.64, 0.9);
    upper.bezierCurveTo(0.52, 0.99, 0.35, 1.0, 0.2, 0.94);
    upper.bezierCurveTo(0.08, 0.89, 0.0, 0.81, 0.06, 0.77);
    upper.bezierCurveTo(0.25, 0.73, 0.47, 0.77, 0.64, 0.9);
    sideShape(upper, side, 0.145, 'paint', 0.024, true);

    const main = new THREE.Shape();
    main.moveTo(0.48, 0.8);
    main.bezierCurveTo(0.32, 0.87, 0.12, 0.87, -0.08, 0.78);
    main.bezierCurveTo(-0.24, 0.72, -0.36, 0.62, -0.35, 0.5);
    main.bezierCurveTo(-0.32, 0.39, -0.19, 0.31, -0.02, 0.3);
    main.bezierCurveTo(0.16, 0.31, 0.32, 0.43, 0.39, 0.57);
    main.quadraticCurveTo(0.46, 0.69, 0.48, 0.8);
    main.holes.push(ventPath([[0.11, 0.69], [0.3, 0.72], [0.26, 0.58], [0.08, 0.56]]));
    main.holes.push(ventPath([[-0.22, 0.49], [-0.08, 0.54], [-0.04, 0.43], [-0.18, 0.4]]));
    sideShape(main, side, 0.185, 'paint', 0.027);

    const lower = new THREE.Shape();
    lower.moveTo(0.33, 0.48);
    lower.bezierCurveTo(0.18, 0.43, -0.08, 0.41, -0.3, 0.45);
    lower.lineTo(-0.25, 0.3);
    lower.bezierCurveTo(-0.08, 0.25, 0.16, 0.26, 0.29, 0.35);
    lower.quadraticCurveTo(0.33, 0.41, 0.33, 0.48);
    sideShape(lower, side, 0.135, 'paint', 0.022, true);

    const tail = new THREE.Shape();
    tail.moveTo(-0.43, 0.91);
    tail.bezierCurveTo(-0.54, 0.99, -0.69, 1.04, -0.84, 1.035);
    tail.lineTo(-0.9, 0.99);
    tail.bezierCurveTo(-0.76, 0.94, -0.62, 0.9, -0.48, 0.88);
    tail.closePath();
    sideShape(tail, side, 0.095, 'paint', 0.02, true);

    const tailVent = ventPath([[-0.76, 0.975], [-0.58, 0.955], [-0.62, 0.925], [-0.79, 0.95]]);
    const vent = new THREE.Shape();
    vent.moveTo(-0.79, 0.99);
    vent.lineTo(-0.53, 0.96);
    vent.lineTo(-0.57, 0.9);
    vent.lineTo(-0.82, 0.94);
    vent.closePath();
    vent.holes.push(tailVent);
    sideShape(vent, side, 0.108, 'carbon', 0.012);
  }

  parts.push(b.part(loftGeometry([
    { z: 0.32, y: 0.29, w: 0.08, h: 0.022 },
    { z: 0.12, y: 0.265, w: 0.13, h: 0.03 },
    { z: -0.12, y: 0.26, w: 0.14, h: 0.035 },
    { z: -0.3, y: 0.29, w: 0.09, h: 0.025 }
  ], { sides: 20, exponent: 0.65, smooth: true }), 'carbon'));

  const intake = new THREE.Shape();
  intake.moveTo(-0.065, -0.024);
  intake.lineTo(0.065, -0.024);
  intake.lineTo(0.048, 0.028);
  intake.quadraticCurveTo(0, 0.045, -0.048, 0.028);
  intake.closePath();
  parts.push(b.part(extrudedShape(intake, 0.014, 0.004), 'carbon', [0, 0.815, 0.755]));
  return parts;
}

function buildBike({ paintColor, estilo = 'naked' }) {
  const b = createBuilder();
  const cfg = ESTILOS[estilo] || ESTILOS.naked;
  const tube = (start, end, radius, material, segments = 8) =>
    b.part(tubeGeometry(start, end, radius, segments), material);

  const esSport = estilo === 'sport';
  const esTurismo = estilo === 'turismo';
  const esAdventure = estilo === 'adventure';
  const esCruiser = estilo === 'cruiser';
  const esEnduro = estilo === 'enduro';
  const offroad = esAdventure || esEnduro;
  const tanRake = Math.tan(cfg.rake);
  const forkZ = (y) => FRONT_Z - tanRake * (y - WHEEL_Y);

  b.addNode('llanta_delantera', buildWheel(b, FRONT_Z, false, { offroad, wire: cfg.wire, sport: esSport }));
  b.addNode('llanta_trasera', buildWheel(b, REAR_Z, true, { offroad, wire: cfg.wire, sport: esSport }));

  /* ---------------------------------- Motor --------------------------------- */
  b.addNode('motor', buildEngine(b, { sport: esSport, cruiser: esCruiser }));

  /* --------------------------------- Tanque --------------------------------- */
  b.addNode('tanque', [
    b.part(
      esSport ? sportTankGeometry() : loftGeometry(cfg.tanque, { sides: 20, exponent: 0.75, peak: 0.12, smooth: true }),
      'paint',
      [0, 0, 0],
      esSport ? [0, -Math.PI / 2, 0] : [0, 0, 0]
    )
  ]);

  /* --------------------------------- Asiento -------------------------------- */
  const baseAsiento = cfg.asiento.map((s) => ({ ...s, y: s.y - 0.032, w: s.w * 0.92, h: s.h * 0.55 }));
  b.addNode('asiento', [
    b.part(loftGeometry(cfg.asiento, { sides: 20, exponent: 0.55, smooth: true }), 'seat'),
    b.part(loftGeometry(baseAsiento, { sides: 16, exponent: 0.6, smooth: true }), 'darkmetal')
  ]);

  /* -------------------------------- Carenado -------------------------------- */
  const carenado = [];
  if (esSport) {
    carenado.push(...buildSportFairing(b));
  } else if (esTurismo) {
    carenado.push(
      b.part(loftGeometry([
        { z: 0.62, y: 0.88, w: 0.13, h: 0.1 },
        { z: 0.54, y: 0.885, w: 0.19, h: 0.15 },
        { z: 0.44, y: 0.87, w: 0.2, h: 0.155 },
        { z: 0.34, y: 0.84, w: 0.17, h: 0.13 }
      ], { sides: 12, exponent: 0.8 }), 'paint'),
      b.part(screenGeometry([
        { z: 0.62, y: 1.0, w: 0.14 },
        { z: 0.58, y: 1.06, w: 0.16 },
        { z: 0.53, y: 1.12, w: 0.16 },
        { z: 0.48, y: 1.17, w: 0.14 },
        { z: 0.44, y: 1.21, w: 0.11 }
      ]), 'glass')
    );
  } else if (esAdventure) {
    carenado.push(
      b.part(loftGeometry([
        { z: 0.5, y: 0.76, w: 0.14, h: 0.015 },
        { z: 0.66, y: 0.755, w: 0.13, h: 0.012 },
        { z: 0.82, y: 0.75, w: 0.09, h: 0.01 },
        { z: 0.9, y: 0.745, w: 0.04, h: 0.008 }
      ], { sides: 8, exponent: 0.6 }), 'paint'),
      b.part(screenGeometry([
        { z: 0.6, y: 1.04, w: 0.14 },
        { z: 0.56, y: 1.11, w: 0.16 },
        { z: 0.51, y: 1.18, w: 0.16 },
        { z: 0.46, y: 1.24, w: 0.14 },
        { z: 0.42, y: 1.29, w: 0.11 }
      ]), 'glass')
    );
    const shroud = [[-0.44, 0.62], [-0.3, 0.86], [-0.12, 0.84], [-0.16, 0.6]];
    for (const side of [1, -1]) {
      carenado.push(b.part(extrudeGeometry(shroud, 0.02), 'paint', [side * 0.175, 0, 0], [0, Math.PI / 2, 0]));
    }
  } else if (esEnduro) {
    carenado.push(
      b.part(extrudeGeometry([[-0.075, -0.1], [0.075, -0.1], [0.065, 0.1], [-0.065, 0.1]], 0.015), 'paint', [0, 1.02, 0.56], [-0.35, 0, 0])
    );
    const placaLateral = [[0.28, 0.78], [0.52, 0.8], [0.55, 0.92], [0.3, 0.9]];
    const shroud = [[-0.36, 0.7], [-0.14, 0.72], [-0.1, 0.92], [-0.3, 0.9]];
    for (const side of [1, -1]) {
      carenado.push(b.part(extrudeGeometry(placaLateral, 0.015), 'paint', [side * 0.115, 0, 0], [0, Math.PI / 2, 0]));
      carenado.push(b.part(extrudeGeometry(shroud, 0.018), 'paint', [side * 0.125, 0, 0], [0, Math.PI / 2, 0]));
    }
  } else if (esCruiser) {
    carenado.push(
      b.part(screenGeometry([{ z: 0, y: 0, w: 0.08 }, { z: -0.012, y: 0.05, w: 0.055 }], 4, 0.008), 'glass', [0, 1.0, 0.61], [-0.5, 0, 0])
    );
  } else {
    carenado.push(
      b.part(extrudeGeometry([[-0.1, -0.06], [-0.13, 0.02], [-0.09, 0.1], [0, 0.13], [0.09, 0.1], [0.13, 0.02], [0.1, -0.06], [0, -0.09]], 0.1), 'paint', [0, 0.88, 0.52]),
      b.part(screenGeometry([{ z: 0, y: 0, w: 0.06 }, { z: -0.015, y: 0.07, w: 0.045 }], 4, 0.008), 'glass', [0, 1.0, 0.56], [-0.5, 0, 0])
    );
  }
  b.addNode('carenado', carenado);

  /* ------------------------------ Guardabarros ------------------------------ */
  const fender = (radius, width, thickness, from, to, zWheel, widthFn) =>
    b.part(
      arcShellGeometry({ radius, width, thickness, from, to, segments: 28, widthFn }),
      'paint',
      [0, WHEEL_Y, zWheel]
    );

  const guardabarroDelantero = [];
  if (esEnduro) {
    guardabarroDelantero.push(fender(0.43, 0.12, 0.014, -0.15 * Math.PI, 0.3 * Math.PI, FRONT_Z));
    for (const side of [1, -1]) {
      guardabarroDelantero.push(tube([side * 0.05, 0.62, 0.66], [side * 0.05, 0.72, 0.73], 0.007, 'darkmetal', 6));
    }
  } else if (esAdventure) {
    guardabarroDelantero.push(fender(0.37, 0.15, 0.014, -0.3 * Math.PI, 0.35 * Math.PI, FRONT_Z));
  } else if (esSport) {
    guardabarroDelantero.push(fender(0.347, 0.13, 0.012, -0.08 * Math.PI, 0.28 * Math.PI, FRONT_Z));
  } else {
    guardabarroDelantero.push(
      fender(0.355, 0.14, 0.014, -0.35 * Math.PI, 0.35 * Math.PI, FRONT_Z, (t) => 0.82 + 0.18 * Math.sin(t * Math.PI))
    );
  }
  b.addNode('guardabarro_delantero', guardabarroDelantero);

  const guardabarroTrasero = [];
  if (esCruiser) {
    guardabarroTrasero.push(
      fender(0.365, 0.21, 0.016, -0.25 * Math.PI, 0.62 * Math.PI, REAR_Z, (t) => 0.85 + 0.15 * t)
    );
    guardabarroTrasero.push(b.part(bevelBoxGeometry(0.14, 0.02, 0.05, 0.006), 'chrome', [0, 0.62, -1.06], [0.35, 0, 0]));
  } else if (esEnduro) {
    guardabarroTrasero.push(fender(0.4, 0.13, 0.014, -0.1 * Math.PI, 0.45 * Math.PI, REAR_Z));
  } else {
    guardabarroTrasero.push(fender(0.36, 0.17, 0.014, -0.3 * Math.PI, 0.4 * Math.PI, REAR_Z));
  }
  guardabarroTrasero.push(b.part(bevelBoxGeometry(0.16, 0.018, 0.24, 0.006), 'darkmetal', [0, 0.66, -0.96], [0.12, 0, 0]));
  b.addNode('guardabarro_trasero', guardabarroTrasero);

  /* -------------------------------- Horquilla ------------------------------- */
  const horquilla = [];
  const forkTopY = offroad ? 1.0 : 0.95;
  for (const x of [-0.085, 0.085]) {
    horquilla.push(tube([x, WHEEL_Y, FRONT_Z], [x, 0.6, forkZ(0.6)], 0.03, 'darkmetal', 16));
    horquilla.push(tube([x, 0.58, forkZ(0.58)], [x, forkTopY, forkZ(forkTopY)], 0.021, 'steel', 16));
    if (esSport) {
      horquilla.push(b.part(latheGeometry([
        [0, -0.15], [0.032, -0.15], [0.036, -0.12], [0.036, 0.1],
        [0.031, 0.15], [0, 0.15]
      ], 32), 'darkmetal', [x, 0.47, forkZ(0.47)], [-cfg.rake, 0, 0]));
      horquilla.push(b.part(torusGeometry(0.031, 0.006, 32, 10), 'rubber', [x, 0.59, forkZ(0.59)], [Math.PI / 2 - cfg.rake, 0, 0]));
      horquilla.push(b.part(cylinderGeometry(0.012, 0.012, 0.018, 16), 'chrome', [x, forkTopY + 0.008, forkZ(forkTopY)], [-cfg.rake, 0, 0]));
      horquilla.push(b.part(curvedTubeGeometry([
        [x * 1.25, 0.83, forkZ(0.83)],
        [x * 1.5, 0.65, forkZ(0.65) + 0.04],
        [x * 1.2, 0.46, FRONT_Z + 0.045],
        [x * 0.85, 0.4, FRONT_Z + 0.05]
      ], 0.004, 42, 8), 'rubber'));
    }
    if (offroad) {
      horquilla.push(b.part(bevelBoxGeometry(0.045, 0.18, 0.04, 0.01), 'paint', [x > 0 ? 0.1 : -0.1, 0.5, forkZ(0.5) + 0.02]));
      for (let i = 0; i < 3; i += 1) {
        horquilla.push(
          b.part(torusGeometry(0.026, 0.007, 16, 6), 'rubber', [x, 0.6 + i * 0.022, forkZ(0.6 + i * 0.022)], [Math.PI / 2 - cfg.rake, 0, 0])
        );
      }
    }
  }
  horquilla.push(b.part(bevelBoxGeometry(0.28, 0.032, 0.09, 0.008), 'darkmetal', [0, 0.87, forkZ(0.87)], [-cfg.rake, 0, 0]));
  horquilla.push(b.part(bevelBoxGeometry(0.27, 0.03, 0.08, 0.008), 'darkmetal', [0, 0.94, forkZ(0.94)], [-cfg.rake, 0, 0]));
  horquilla.push(tube([-0.11, WHEEL_Y, FRONT_Z], [0.11, WHEEL_Y, FRONT_Z], 0.012, 'steel', 10));
  b.addNode('horquilla', horquilla);

  /* --------------------------------- Manubrio ------------------------------- */
  const manubrio = [];
  const grip = (x, y, z, angleZ) => {
    manubrio.push(b.part(cylinderGeometry(0.024, 0.024, 0.11, 14), 'rubber', [x, y, z], [0, 0, Math.PI / 2 + angleZ]));
    manubrio.push(b.part(cylinderGeometry(0.026, 0.026, 0.012, 14), 'chrome', [x + Math.sign(x) * 0.058, y, z], [0, 0, Math.PI / 2 + angleZ]));
  };
  if (esSport) {
    for (const side of [1, -1]) {
      manubrio.push(tube([side * 0.05, 0.93, forkZ(0.93)], [side * 0.14, 0.915, 0.4], 0.018, 'darkmetal', 10));
      manubrio.push(tube([side * 0.14, 0.915, 0.4], [side * 0.3, 0.905, 0.33], 0.016, 'darkmetal', 10));
      grip(side * 0.345, 0.903, 0.315, -0.05);
      manubrio.push(tube([side * 0.27, 0.905, 0.34], [side * 0.18, 0.895, 0.45], 0.006, 'steel', 8));
      manubrio.push(b.part(bevelBoxGeometry(0.04, 0.035, 0.05, 0.008), 'darkmetal', [side * 0.24, 0.91, 0.35]));
    }
    manubrio.push(b.part(bevelBoxGeometry(0.13, 0.03, 0.08, 0.008), 'darkmetal', [0, 0.965, 0.5], [0.3, 0, 0]));
    manubrio.push(b.part(bevelBoxGeometry(0.1, 0.012, 0.055, 0.004), 'display', [0, 0.982, 0.495], [0.3, 0, 0]));
  } else if (esCruiser) {
    for (const side of [1, -1]) {
      manubrio.push(tube([side * 0.06, 0.97, forkZ(0.97)], [side * 0.18, 1.04, 0.36], 0.018, 'chrome', 10));
      manubrio.push(tube([side * 0.18, 1.04, 0.36], [side * 0.33, 1.06, 0.2], 0.016, 'chrome', 10));
      grip(side * 0.375, 1.06, 0.16, 0.08);
      manubrio.push(tube([side * 0.29, 1.05, 0.22], [side * 0.23, 1.01, 0.38], 0.006, 'steel', 8));
      manubrio.push(b.part(bevelBoxGeometry(0.045, 0.04, 0.055, 0.008), 'chrome', [side * 0.25, 1.05, 0.24]));
    }
    manubrio.push(b.part(bevelBoxGeometry(0.14, 0.035, 0.09, 0.008), 'chrome', [0, 1.0, 0.47], [0.2, 0, 0]));
    manubrio.push(b.part(bevelBoxGeometry(0.11, 0.012, 0.06, 0.004), 'display', [0, 1.021, 0.465], [0.2, 0, 0]));
  } else {
    const barY = cfg.barY;
    for (const side of [1, -1]) {
      manubrio.push(tube([side * 0.05, 0.95, forkZ(0.95)], [side * 0.06, barY - 0.04, 0.46], 0.018, 'darkmetal', 10));
      manubrio.push(tube([side * 0.06, barY - 0.04, 0.46], [side * 0.3, barY, 0.39], 0.016, 'darkmetal', 10));
      grip(side * 0.345, barY + 0.005, 0.375, 0.04);
      manubrio.push(tube([side * 0.27, barY - 0.01, 0.4], [side * 0.22, barY - 0.05, 0.53], 0.006, 'steel', 8));
      manubrio.push(b.part(bevelBoxGeometry(0.04, 0.035, 0.05, 0.008), 'darkmetal', [side * 0.23, barY - 0.01, 0.41]));
    }
    manubrio.push(b.part(bevelBoxGeometry(0.14, 0.035, 0.09, 0.008), 'darkmetal', [0, barY - 0.08, 0.49], [0.2, 0, 0]));
    manubrio.push(b.part(bevelBoxGeometry(0.11, 0.012, 0.06, 0.004), 'display', [0, barY - 0.059, 0.485], [0.2, 0, 0]));
    if (esAdventure) {
      for (const side of [1, -1]) {
        manubrio.push(
          b.part(extrudeGeometry([[-0.05, -0.04], [0.06, -0.02], [0.07, 0.03], [-0.04, 0.05]], 0.02), 'paint', [side * 0.37, barY + 0.01, 0.4], [0, side * 0.5, 0])
        );
      }
    }
    if (esEnduro) {
      manubrio.push(tube([-0.24, barY + 0.02, 0.38], [0.24, barY + 0.02, 0.38], 0.008, 'darkmetal', 8));
      manubrio.push(b.part(bevelBoxGeometry(0.12, 0.03, 0.035, 0.01), 'paint', [0, barY + 0.02, 0.38]));
    }
  }
  b.addNode('manubrio', manubrio);

  /* ---------------------------------- Escape -------------------------------- */
  const muffler = (x, y, z, length, r, material, tilt = 0) => {
    const profile = [
      [0, -length / 2],
      [r * 0.7, -length / 2],
      [r * 0.95, -length / 2 + 0.06],
      [r, 0.05],
      [r * 0.85, length / 2 - 0.05],
      [r * 0.6, length / 2 - 0.01],
      [r * 0.45, length / 2],
      [0, length / 2]
    ];
    return b.part(latheGeometry(profile, 28), material, [x, y, z], [Math.PI / 2 + tilt, 0, 0]);
  };
  const escape = [];
  if (esCruiser) {
    for (const side of [1, -1]) {
      escape.push(tube([side * 0.02, 0.5, 0.28], [side * 0.12, 0.37, 0.16], 0.027, 'chrome', 12));
      escape.push(tube([side * 0.12, 0.37, 0.16], [side * 0.2, 0.35, -0.08], 0.027, 'chrome', 12));
      escape.push(muffler(side * 0.22, 0.4, -0.36, 0.52, 0.078, 'chrome'));
      escape.push(b.part(cylinderGeometry(0.05, 0.05, 0.014, 20), 'darkmetal', [side * 0.22, 0.4, -0.62], [Math.PI / 2, 0, 0]));
    }
  } else if (esEnduro) {
    escape.push(tube([0.02, 0.5, 0.28], [0.16, 0.62, 0.14], 0.026, 'chrome', 12));
    escape.push(tube([0.16, 0.62, 0.14], [0.2, 0.68, -0.1], 0.026, 'chrome', 12));
    escape.push(muffler(0.21, 0.72, -0.34, 0.4, 0.068, 'chrome', -0.08));
    escape.push(b.part(cylinderGeometry(0.042, 0.042, 0.014, 18), 'darkmetal', [0.21, 0.735, -0.54], [Math.PI / 2 - 0.08, 0, 0]));
  } else {
    if (esSport) {
      for (const x of [-0.075, -0.025, 0.025, 0.075]) {
        escape.push(b.part(curvedTubeGeometry([
          [x, 0.7, 0.19],
          [x * 1.15, 0.55, 0.31],
          [x * 1.45, 0.38, 0.3],
          [0.12 + x * 0.25, 0.325, 0.12],
          [0.18, 0.35, -0.12]
        ], 0.014, 56, 12), 'chrome'));
      }
      escape.push(b.part(curvedTubeGeometry([
        [0.18, 0.35, -0.12], [0.21, 0.36, -0.24], [0.23, 0.42, -0.36]
      ], 0.035, 28, 14), 'chrome'));
      escape.push(muffler(0.235, 0.44, -0.43, 0.46, 0.088, 'darkmetal', 0.1));
      const heatShield = new THREE.Shape();
      heatShield.moveTo(-0.64, 0.46);
      heatShield.bezierCurveTo(-0.51, 0.51, -0.3, 0.52, -0.18, 0.48);
      heatShield.lineTo(-0.2, 0.4);
      heatShield.bezierCurveTo(-0.35, 0.38, -0.54, 0.39, -0.64, 0.43);
      heatShield.quadraticCurveTo(-0.67, 0.445, -0.64, 0.46);
      escape.push(b.part(extrudedShape(heatShield, 0.012, 0.003, 12), 'steel', [0.318, 0, 0], [0, -Math.PI / 2, 0]));
      escape.push(b.part(latheGeometry([
        [0, -0.07], [0.063, -0.07], [0.068, -0.035], [0.054, 0.055],
        [0.043, 0.068], [0.034, 0.068], [0.034, 0.045], [0, 0.045]
      ], 40), 'carbon', [0.235, 0.463, -0.67], [Math.PI / 2 + 0.1, 0, 0]));
      escape.push(b.part(torusGeometry(0.043, 0.004, 32, 8), 'darkmetal', [0.235, 0.47, -0.735]));
    } else {
      escape.push(tube([0.02, 0.5, 0.28], [0.1, 0.38, 0.2], 0.027, 'chrome', 12));
      escape.push(tube([0.1, 0.38, 0.2], [0.17, 0.34, -0.02], 0.027, 'chrome', 12));
      escape.push(tube([0.17, 0.34, -0.02], [0.21, 0.38, -0.2], 0.029, 'chrome', 12));
      escape.push(muffler(0.22, 0.4, -0.42, 0.44, 0.08, 'chrome'));
      escape.push(b.part(cylinderGeometry(0.048, 0.048, 0.014, 20), 'darkmetal', [0.22, 0.4, -0.64], [Math.PI / 2, 0, 0]));
    }
    if (esTurismo) {
      escape.push(tube([-0.02, 0.5, 0.28], [-0.12, 0.37, 0.16], 0.026, 'chrome', 12));
      escape.push(tube([-0.12, 0.37, 0.16], [-0.2, 0.35, -0.08], 0.026, 'chrome', 12));
      escape.push(muffler(-0.22, 0.4, -0.36, 0.42, 0.072, 'chrome'));
      escape.push(b.part(cylinderGeometry(0.044, 0.044, 0.014, 18), 'darkmetal', [-0.22, 0.4, -0.57], [Math.PI / 2, 0, 0]));
    }
    if (esAdventure) {
      escape.push(b.part(bevelBoxGeometry(0.1, 0.015, 0.24, 0.005), 'darkmetal', [0.22, 0.475, -0.42]));
    }
  }
  b.addNode('escape', escape);

  /* ------------------------- Detalles no editables -------------------------- */
  b.addNode('det_tanque', [
    b.part(cylinderGeometry(0.042, 0.042, 0.014, 18), 'chrome', [0, cfg.tapaY, 0.08]),
    b.part(cylinderGeometry(0.048, 0.048, 0.008, 18), 'darkmetal', [0, cfg.tapaY - 0.008, 0.08])
  ]);

  const headTopZ = forkZ(0.97);
  const detChasis = [
    tube([0, 0.98, headTopZ], [0, 0.8, headTopZ + 0.055], 0.032, 'darkmetal', 12),
    tube([-0.05, 0.9, headTopZ + 0.03], [-0.11, 0.56, -0.12], 0.019, 'darkmetal'),
    tube([0.05, 0.9, headTopZ + 0.03], [0.11, 0.56, -0.12], 0.019, 'darkmetal'),
    tube([-0.05, 0.86, headTopZ + 0.05], [-0.115, 0.38, 0.28], 0.017, 'darkmetal'),
    tube([0.05, 0.86, headTopZ + 0.05], [0.115, 0.38, 0.28], 0.017, 'darkmetal'),
    tube([-0.115, 0.38, 0.28], [-0.115, 0.37, -0.12], 0.015, 'darkmetal'),
    tube([0.115, 0.38, 0.28], [0.115, 0.37, -0.12], 0.015, 'darkmetal'),
    tube([-0.11, 0.56, -0.12], [-0.09, 0.88, -0.55], 0.013, 'darkmetal'),
    tube([0.11, 0.56, -0.12], [0.09, 0.88, -0.55], 0.013, 'darkmetal'),
    tube([-0.115, 0.56, -0.12], [0.115, 0.56, -0.12], 0.014, 'darkmetal'),
    tube([-0.09, 0.88, -0.55], [0.09, 0.88, -0.55], 0.012, 'darkmetal'),
    b.part(cylinderGeometry(0.055, 0.055, 0.02, 20), 'steel', [-0.1, 0.44, -0.06], [0, 0, Math.PI / 2]),
    tube([-0.1, 0.495, -0.06], [-0.1, 0.425, -0.72], 0.008, 'darkmetal', 6),
    tube([-0.1, 0.385, -0.06], [-0.1, 0.245, -0.72], 0.008, 'darkmetal', 6),
    tube([-0.24, 0.31, -0.12], [0.24, 0.31, -0.12], 0.013, 'metal'),
    tube([-0.15, 0.3, -0.16], [-0.23, 0.05, -0.3], 0.011, 'metal')
  ];
  for (const side of [1, -1]) {
    detChasis.push(
      b.part(loftGeometry([
        { z: -0.1, y: 0.42, w: 0.028, h: 0.05 },
        { z: -0.4, y: 0.37, w: 0.026, h: 0.045 },
        { z: -0.7, y: 0.33, w: 0.024, h: 0.04 }
      ], { sides: 8, exponent: 0.6 }), 'darkmetal', [side * 0.125, 0, 0])
    );
  }
  if (esCruiser) {
    for (const side of [1, -1]) {
      detChasis.push(tube([side * 0.13, 0.78, -0.34], [side * 0.14, 0.4, -0.6], 0.016, 'chrome', 10));
      const dx = 0.01; const dy = -0.38; const dz = -0.26;
      const len = Math.hypot(dx, dy, dz);
      for (let i = 0; i < 6; i += 1) {
        const t = 0.15 + i * 0.12;
        detChasis.push(
          b.part(torusGeometry(0.032, 0.007, 14, 6), 'darkmetal',
            [side * (0.13 + dx * t), 0.78 + dy * t, -0.34 + dz * t],
            [Math.atan2(dz, -dy) + Math.PI / 2, 0, 0])
        );
      }
      void len;
    }
  } else {
    detChasis.push(tube([0.05, 0.78, -0.3], [0.1, 0.45, -0.5], 0.018, 'chrome', 12));
    detChasis.push(tube([0.05, 0.78, -0.3], [0.08, 0.6, -0.42], 0.032, 'darkmetal', 14));
    detChasis.push(b.part(springGeometry([0.064, 0.715, -0.345], [0.092, 0.5, -0.47], 0.037, 8, 0.006), 'chrome'));
    detChasis.push(b.part(cylinderGeometry(0.045, 0.045, 0.018, 24), 'darkmetal', [0.06, 0.72, -0.34], [0.45, 0, 0]));
    detChasis.push(b.part(cylinderGeometry(0.045, 0.045, 0.018, 24), 'darkmetal', [0.094, 0.49, -0.48], [0.45, 0, 0]));
  }
  if (esSport) {
    for (const side of [1, -1]) {
      detChasis.push(
        tube([side * 0.14, 0.42, 0.05], [side * 0.2, 0.45, -0.22], 0.012, 'darkmetal'),
        tube([side * 0.2, 0.45, -0.22], [side * 0.22, 0.38, -0.28], 0.014, 'steel'),
        b.part(cylinderGeometry(0.014, 0.014, 0.06, 8), 'rubber', [side * 0.25, 0.38, -0.29], [0, 0, Math.PI / 2])
      );
    }
  } else if (esCruiser) {
    for (const side of [1, -1]) {
      detChasis.push(
        tube([side * 0.12, 0.36, 0.1], [side * 0.22, 0.33, 0.28], 0.011, 'chrome'),
        b.part(cylinderGeometry(0.016, 0.016, 0.1, 10), 'chrome', [side * 0.24, 0.33, 0.32], [0, 0, Math.PI / 2]),
        b.part(cylinderGeometry(0.02, 0.02, 0.08, 10), 'rubber', [side * 0.3, 0.33, 0.32], [0, 0, Math.PI / 2])
      );
    }
  } else {
    for (const side of [1, -1]) {
      detChasis.push(
        b.part(bevelBoxGeometry(0.05, 0.025, 0.09, 0.006), 'darkmetal', [side * 0.2, 0.32, -0.1]),
        b.part(cylinderGeometry(0.014, 0.014, 0.07, 8), 'rubber', [side * 0.25, 0.32, -0.1], [0, 0, Math.PI / 2])
      );
    }
  }
  if (esEnduro) {
    detChasis.push(
      b.part(bevelBoxGeometry(0.3, 0.02, 0.42, 0.008), 'steel', [0, 0.285, 0.12]),
      b.part(bevelBoxGeometry(0.02, 0.07, 0.42, 0.006), 'steel', [0.15, 0.315, 0.12]),
      b.part(bevelBoxGeometry(0.02, 0.07, 0.42, 0.006), 'steel', [-0.15, 0.315, 0.12])
    );
  }
  if (esSport) {
    for (const side of [-1, 1]) {
      const arm = new THREE.Shape();
      arm.moveTo(-0.12, 0.44);
      arm.lineTo(-0.68, 0.38);
      arm.quadraticCurveTo(-0.76, 0.35, -0.71, 0.29);
      arm.lineTo(-0.14, 0.34);
      arm.closePath();
      const slot = new THREE.Path();
      slot.moveTo(-0.25, 0.385);
      slot.lineTo(-0.6, 0.35);
      slot.lineTo(-0.59, 0.325);
      slot.lineTo(-0.25, 0.355);
      slot.closePath();
      arm.holes.push(slot);
      detChasis.push(b.part(extrudedShape(arm, 0.035, 0.007), 'darkmetal', [side * 0.13, 0, 0], [0, -Math.PI / 2, 0]));
    }
  }
  if (!esCruiser) detChasis.push(...chainLinkParts(b));
  b.addNode('det_chasis', detChasis);

  const detAsiento = [
    tube([-0.09, 0.84, -0.14], [-0.08, 0.9, -0.6], 0.012, 'darkmetal'),
    tube([0.09, 0.84, -0.14], [0.08, 0.9, -0.6], 0.012, 'darkmetal'),
    tube([-0.08, 0.9, -0.6], [-0.15, 0.95, -0.76], 0.012, 'chrome'),
    tube([0.08, 0.9, -0.6], [0.15, 0.95, -0.76], 0.012, 'chrome'),
    b.part(bevelBoxGeometry(0.03, 0.16, 0.3, 0.01), 'darkmetal', [0.115, 0.74, -0.3]),
    b.part(bevelBoxGeometry(0.03, 0.16, 0.3, 0.01), 'darkmetal', [-0.115, 0.74, -0.3]),
    b.part(bevelBoxGeometry(0.16, 0.06, 0.34, 0.015), 'darkmetal', [0, 0.75, -0.72], [0.1, 0, 0])
  ];
  b.addNode('det_asiento', detAsiento);

  const detTrasera = [
    b.part(bevelBoxGeometry(0.16, 0.02, 0.12, 0.006), 'darkmetal', [0, 0.63, -0.99], [0.12, 0, 0]),
    b.part(extrudeGeometry([[-0.09, -0.055], [0.09, -0.055], [0.09, 0.055], [-0.09, 0.055]], 0.008), 'plate', [0, 0.56, -1.03], [0.12, 0, 0]),
    b.part(bevelBoxGeometry(0.14, 0.035, 0.025, 0.008), 'tail', [0, 0.68, -0.95]),
    b.part(bevelBoxGeometry(0.035, 0.025, 0.02, 0.006), 'amber', [0.15, 0.64, -0.98]),
    b.part(bevelBoxGeometry(0.035, 0.025, 0.02, 0.006), 'amber', [-0.15, 0.64, -0.98])
  ];
  if (esTurismo || esAdventure) {
    const rackY = 0.92;
    detTrasera.push(
      tube([0.14, 0.9, -0.55], [0.14, rackY, -0.95], 0.011, 'darkmetal'),
      tube([-0.14, 0.9, -0.55], [-0.14, rackY, -0.95], 0.011, 'darkmetal'),
      tube([-0.14, rackY, -0.68], [0.14, rackY, -0.68], 0.011, 'darkmetal'),
      tube([-0.14, rackY, -0.82], [0.14, rackY, -0.82], 0.011, 'darkmetal'),
      tube([-0.14, rackY, -0.94], [0.14, rackY, -0.94], 0.011, 'darkmetal'),
      b.part(bevelBoxGeometry(0.3, 0.012, 0.32, 0.004), 'darkmetal', [0, rackY + 0.008, -0.81])
    );
  }
  if (esCruiser) {
    detTrasera.push(
      tube([0.1, 0.88, -0.55], [0.16, 1.03, -0.88], 0.011, 'chrome', 6),
      tube([-0.1, 0.88, -0.55], [-0.16, 1.03, -0.88], 0.011, 'chrome', 6),
      tube([-0.16, 1.03, -0.88], [0.16, 1.03, -0.88], 0.009, 'chrome', 6),
      b.part(bevelBoxGeometry(0.2, 0.12, 0.04, 0.015), 'seat', [0, 0.97, -0.87], [0.25, 0, 0])
    );
  }
  b.addNode('det_trasera', detTrasera);

  /* ------------------------------ Faro y espejos ---------------------------- */
  const faro = [];
  const bucket = (x, y, z, r) => {
    faro.push(b.part(latheGeometry([[0, -0.07], [r * 0.8, -0.07], [r, -0.02], [r * 1.02, 0.05]], 26), 'darkmetal', [x, y, z], [Math.PI / 2, 0, 0]));
    faro.push(b.part(cylinderGeometry(r * 0.94, r * 0.94, 0.014, 26), 'light', [x, y, z + 0.052], [Math.PI / 2, 0, 0]));
    faro.push(b.part(torusGeometry(r * 0.97, 0.009, 24, 7), 'chrome', [x, y, z + 0.05]));
  };
  if (esSport) {
    for (const side of [-1, 1]) {
      const optic = new THREE.Shape();
      optic.moveTo(-0.068, -0.026);
      optic.lineTo(0.052, -0.036);
      optic.lineTo(0.075, 0.002);
      optic.lineTo(0.022, 0.041);
      optic.lineTo(-0.055, 0.027);
      optic.closePath();
      const x = side * 0.078;
      faro.push(b.part(extrudedShape(optic, 0.02, 0.004), 'carbon', [x, 0.875, 0.715], [0, side * 0.12, side * -0.08]));
      const lens = new THREE.Shape();
      lens.moveTo(-0.055, -0.017);
      lens.lineTo(0.042, -0.025);
      lens.lineTo(0.059, 0.002);
      lens.lineTo(0.017, 0.029);
      lens.lineTo(-0.044, 0.019);
      lens.closePath();
      faro.push(b.part(extrudedShape(lens, 0.006, 0.0015), 'light', [x, 0.875, 0.73], [0, side * 0.12, side * -0.08]));
      for (const offset of [-0.022, 0.022]) {
        faro.push(b.part(cylinderGeometry(0.015, 0.017, 0.009, 24), 'light', [x + offset, 0.873, 0.738], [Math.PI / 2, 0, 0]));
      }
      const ledPoints = [
        [x - 0.06, 0.895, 0.742], [x - 0.02, 0.91, 0.744],
        [x + 0.024, 0.916, 0.742], [x + 0.063, 0.887, 0.741]
      ];
      faro.push(b.part(curvedTubeGeometry(ledPoints, 0.0038, 32, 8), 'light'));
    }
    faro.push(b.part(bevelBoxGeometry(0.05, 0.008, 0.01, 0.003), 'light', [0, 0.975, 0.675]));
    faro.push(b.part(bevelBoxGeometry(0.03, 0.022, 0.018, 0.005), 'amber', [0.17, 0.85, 0.61]));
    faro.push(b.part(bevelBoxGeometry(0.03, 0.022, 0.018, 0.005), 'amber', [-0.17, 0.85, 0.61]));
  } else {
    const r = esCruiser ? 0.115 : esEnduro ? 0.088 : 0.105;
    const yFaro = esEnduro ? 1.0 : 0.9;
    const zFaro = esEnduro ? 0.58 : 0.58;
    bucket(0, yFaro, zFaro, r);
    if (esCruiser) {
      faro.push(b.part(bevelBoxGeometry(0.26, 0.02, 0.09, 0.006), 'chrome', [0, 1.005, 0.6], [0.2, 0, 0]));
    }
    faro.push(b.part(bevelBoxGeometry(0.035, 0.025, 0.02, 0.006), 'amber', [0.14, yFaro, 0.6]));
    faro.push(b.part(bevelBoxGeometry(0.035, 0.025, 0.02, 0.006), 'amber', [-0.14, yFaro, 0.6]));
  }
  b.addNode('faro', faro);

  const anclaEspejo = esCruiser
    ? { x: 0.39, y: 1.06, z: 0.16, tipY: 1.2, tipZ: 0.19 }
    : esSport
      ? { x: 0.15, y: 1.02, z: 0.54, endX: 0.35, tipY: 1.13, tipZ: 0.53 }
      : { x: 0.36, y: cfg.barY, z: 0.38, tipY: cfg.barY + 0.13, tipZ: 0.42 };
  const espejos = [];
  const housing = [[-0.05, -0.03], [0.05, -0.03], [0.055, 0.02], [0, 0.04], [-0.055, 0.02]];
  const caraEspejo = [[-0.04, -0.022], [0.04, -0.022], [0.044, 0.014], [0, 0.03], [-0.044, 0.014]];
  for (const side of [1, -1]) {
    const mirrorX = anclaEspejo.endX ?? anclaEspejo.x - 0.03;
    espejos.push(
      esSport
        ? b.part(curvedTubeGeometry([
          [side * anclaEspejo.x, anclaEspejo.y, anclaEspejo.z],
          [side * 0.24, 1.075, 0.55],
          [side * mirrorX, anclaEspejo.tipY, anclaEspejo.tipZ]
        ], 0.008, 32, 10), 'carbon')
        : tube([side * anclaEspejo.x, anclaEspejo.y, anclaEspejo.z], [side * mirrorX, anclaEspejo.tipY, anclaEspejo.tipZ], 0.009, 'darkmetal', 8)
    );
    if (esSport) {
      const aero = new THREE.Shape();
      aero.moveTo(-0.075, -0.022);
      aero.bezierCurveTo(-0.055, -0.045, 0.045, -0.042, 0.075, -0.005);
      aero.bezierCurveTo(0.05, 0.032, -0.025, 0.048, -0.07, 0.018);
      aero.closePath();
      espejos.push(b.part(extrudedShape(aero, 0.022, 0.006, 12), 'carbon', [side * mirrorX, anclaEspejo.tipY + 0.025, anclaEspejo.tipZ], [0, side * 0.32, side * 0.08]));
      espejos.push(b.part(extrudeGeometry(caraEspejo, 0.004), 'mirror', [side * mirrorX, anclaEspejo.tipY + 0.025, anclaEspejo.tipZ - 0.014], [0, side * 0.32, side * 0.08]));
    } else {
      espejos.push(b.part(extrudeGeometry(housing, 0.016), 'darkmetal', [side * mirrorX, anclaEspejo.tipY + 0.03, anclaEspejo.tipZ], [0, side * 0.35, 0]));
      espejos.push(b.part(extrudeGeometry(caraEspejo, 0.004), 'mirror', [side * mirrorX, anclaEspejo.tipY + 0.03, anclaEspejo.tipZ - 0.009], [0, side * 0.35, 0]));
    }
  }
  b.addNode('espejos', espejos);

  /* -------------------------------- Accesorios ------------------------------ */
  const alforjas = [];
  for (const side of [1, -1]) {
    alforjas.push(b.part(bevelBoxGeometry(0.14, 0.3, 0.36, 0.02), 'leather', [side * 0.32, 0.58, -0.55]));
    alforjas.push(b.part(bevelBoxGeometry(0.15, 0.1, 0.37, 0.02), 'leather', [side * 0.32, 0.74, -0.55]));
    alforjas.push(tube([side * 0.395, 0.72, -0.66], [side * 0.395, 0.56, -0.66], 0.009, 'darkmetal', 6));
    alforjas.push(b.part(bevelBoxGeometry(0.014, 0.035, 0.045, 0.004), 'chrome', [side * 0.4, 0.58, -0.66]));
    alforjas.push(tube([side * 0.27, 0.78, -0.45], [side * 0.3, 0.72, -0.5], 0.01, 'darkmetal', 6));
  }
  b.addNode('alforjas', alforjas);

  b.addNode('cupula', [
    b.part(screenGeometry([
      { z: 0.62, y: 1.08, w: 0.16 },
      { z: 0.58, y: 1.15, w: 0.18 },
      { z: 0.53, y: 1.22, w: 0.18 },
      { z: 0.48, y: 1.28, w: 0.16 },
      { z: 0.44, y: 1.33, w: 0.13 }
    ]), 'glass'),
    tube([0.11, 1.02, 0.54], [0.14, 1.2, 0.52], 0.008, 'darkmetal', 6),
    tube([-0.11, 1.02, 0.54], [-0.14, 1.2, 0.52], 0.008, 'darkmetal', 6)
  ]);

  b.addNode('escape_deportivo', [
    b.part(latheGeometry([[0, -0.21], [0.07, -0.21], [0.095, -0.12], [0.095, 0.1], [0.075, 0.18], [0.05, 0.21], [0, 0.21]], 28), 'darkmetal', [0.23, 0.44, -0.45], [Math.PI / 2, 0, 0]),
    b.part(latheGeometry([[0, -0.04], [0.052, -0.04], [0.04, 0.04], [0, 0.04]], 22), 'chrome', [0.23, 0.44, -0.68], [Math.PI / 2, 0, 0]),
    b.part(cylinderGeometry(0.099, 0.099, 0.012, 24), 'chrome', [0.23, 0.44, -0.26], [Math.PI / 2, 0, 0])
  ]);

  const defensas = [];
  for (const side of [1, -1]) {
    const puntos = [
      [side * 0.27, 0.36, 0.26],
      [side * 0.27, 0.62, 0.34],
      [side * 0.27, 0.78, 0.16],
      [side * 0.27, 0.66, -0.04],
      [side * 0.27, 0.38, 0.02]
    ];
    for (let i = 0; i < puntos.length - 1; i += 1) {
      defensas.push(tube(puntos[i], puntos[i + 1], 0.015, 'chrome', 8));
    }
  }
  defensas.push(tube([-0.27, 0.62, 0.34], [0.27, 0.62, 0.34], 0.012, 'chrome', 8));
  defensas.push(tube([-0.27, 0.66, -0.04], [0.27, 0.66, -0.04], 0.012, 'chrome', 8));
  b.addNode('defensas', defensas);

  b.addNode('baul', [
    b.part(bevelBoxGeometry(0.36, 0.26, 0.34, 0.025), 'darkmetal', [0, 1.0, -0.86]),
    b.part(bevelBoxGeometry(0.38, 0.05, 0.36, 0.02), 'darkmetal', [0, 1.145, -0.86]),
    b.part(bevelBoxGeometry(0.13, 0.016, 0.02, 0.005), 'chrome', [0, 1.02, -1.035]),
    b.part(bevelBoxGeometry(0.04, 0.05, 0.015, 0.005), 'tail', [0.13, 0.97, -1.035]),
    b.part(bevelBoxGeometry(0.04, 0.05, 0.015, 0.005), 'tail', [-0.13, 0.97, -1.035]),
    b.part(bevelBoxGeometry(0.03, 0.02, 0.26, 0.006), 'metal', [0.1, 0.855, -0.82]),
    b.part(bevelBoxGeometry(0.03, 0.02, 0.26, 0.006), 'metal', [-0.1, 0.855, -0.82])
  ]);

  const portaequipajes = [
    tube([0.15, 0.82, -0.6], [0.15, 0.88, -0.96], 0.01, 'darkmetal', 8),
    tube([-0.15, 0.82, -0.6], [-0.15, 0.88, -0.96], 0.01, 'darkmetal', 8),
    tube([-0.15, 0.88, -0.66], [0.15, 0.88, -0.66], 0.01, 'darkmetal', 8),
    tube([-0.15, 0.88, -0.81], [0.15, 0.88, -0.81], 0.01, 'darkmetal', 8),
    tube([-0.15, 0.88, -0.95], [0.15, 0.88, -0.95], 0.01, 'darkmetal', 8),
    b.part(bevelBoxGeometry(0.32, 0.01, 0.34, 0.004), 'darkmetal', [0, 0.888, -0.81]),
    tube([0.15, 0.82, -0.72], [0.15, 0.68, -0.58], 0.008, 'darkmetal', 6),
    tube([-0.15, 0.82, -0.72], [-0.15, 0.68, -0.58], 0.008, 'darkmetal', 6)
  ];
  b.addNode('portaequipajes', portaequipajes);

  b.addNode('parabrisas_alto', [
    b.part(screenGeometry([
      { z: 0.6, y: 1.12, w: 0.18 },
      { z: 0.56, y: 1.2, w: 0.2 },
      { z: 0.51, y: 1.28, w: 0.2 },
      { z: 0.46, y: 1.35, w: 0.18 },
      { z: 0.42, y: 1.41, w: 0.14 }
    ]), 'glass'),
    tube([0.14, 1.02, 0.56], [0.15, 1.23, 0.5], 0.007, 'darkmetal', 6),
    tube([-0.14, 1.02, 0.56], [-0.15, 1.23, 0.5], 0.007, 'darkmetal', 6),
    tube([-0.15, 1.23, 0.5], [0.15, 1.23, 0.5], 0.006, 'darkmetal', 6)
  ]);

  b.addNode('protector_carter', [
    b.part(bevelBoxGeometry(0.34, 0.02, 0.46, 0.008), 'steel', [0, 0.275, 0.1]),
    b.part(bevelBoxGeometry(0.34, 0.08, 0.02, 0.006), 'steel', [0, 0.31, 0.34], [-0.4, 0, 0]),
    b.part(bevelBoxGeometry(0.02, 0.06, 0.4, 0.006), 'steel', [0.17, 0.3, 0.1]),
    b.part(bevelBoxGeometry(0.02, 0.06, 0.4, 0.006), 'steel', [-0.17, 0.3, 0.1]),
    b.part(cylinderGeometry(0.012, 0.012, 0.01, 8), 'darkmetal', [0.12, 0.285, 0.28]),
    b.part(cylinderGeometry(0.012, 0.012, 0.01, 8), 'darkmetal', [-0.12, 0.285, 0.28])
  ]);

  // El color de pintura se define en el material del GLB y se sobreescribe desde el editor.
  return { nodes: b.nodes, paintColor };
}

/* --------------------------- Serialización GLB ----------------------------- */
function buildMaterials(paintColor) {
  const dobleCara = { doubleSided: true };
  return {
    paint: {
      name: 'Pintura',
      ...dobleCara,
      pbrMetallicRoughness: {
        baseColorFactor: [...paintColor, 1],
        metallicFactor: 0.25,
        roughnessFactor: 0.24
      },
      extensions: {
        KHR_materials_clearcoat: {
          clearcoatFactor: 1.0,
          clearcoatRoughnessFactor: 0.08
        }
      }
    },
    rim: {
      name: 'Rin',
      ...dobleCara,
      pbrMetallicRoughness: {
        baseColorFactor: [0.16, 0.17, 0.19, 1],
        metallicFactor: 0.75,
        roughnessFactor: 0.35
      }
    },
    rubber: {
      name: 'Caucho',
      ...dobleCara,
      pbrMetallicRoughness: {
        baseColorFactor: [0.035, 0.035, 0.04, 1],
        metallicFactor: 0.0,
        roughnessFactor: 0.95
      }
    },
    metal: {
      name: 'Aluminio',
      ...dobleCara,
      pbrMetallicRoughness: {
        baseColorFactor: [0.68, 0.7, 0.74, 1],
        metallicFactor: 0.9,
        roughnessFactor: 0.28
      }
    },
    chrome: {
      name: 'Cromo',
      ...dobleCara,
      pbrMetallicRoughness: {
        baseColorFactor: [0.92, 0.94, 0.97, 1],
        metallicFactor: 1.0,
        roughnessFactor: 0.07
      }
    },
    steel: {
      name: 'Acero inoxidable',
      ...dobleCara,
      pbrMetallicRoughness: {
        baseColorFactor: [0.78, 0.8, 0.83, 1],
        metallicFactor: 1.0,
        roughnessFactor: 0.18
      }
    },
    darkmetal: {
      name: 'Metal oscuro',
      ...dobleCara,
      pbrMetallicRoughness: {
        baseColorFactor: [0.05, 0.055, 0.06, 1],
        metallicFactor: 0.3,
        roughnessFactor: 0.55
      }
    },
    carbon: {
      name: 'Fibra de carbono',
      ...dobleCara,
      pbrMetallicRoughness: {
        baseColorFactor: [0.025, 0.03, 0.038, 1],
        metallicFactor: 0.45,
        roughnessFactor: 0.32
      },
      extensions: {
        KHR_materials_clearcoat: {
          clearcoatFactor: 0.75,
          clearcoatRoughnessFactor: 0.18
        }
      }
    },
    seat: {
      name: 'Cuero sintético',
      ...dobleCara,
      pbrMetallicRoughness: {
        baseColorFactor: [0.055, 0.055, 0.065, 1],
        metallicFactor: 0.05,
        roughnessFactor: 0.72
      }
    },
    leather: {
      name: 'Cuero marrón',
      ...dobleCara,
      pbrMetallicRoughness: {
        baseColorFactor: [0.26, 0.16, 0.09, 1],
        metallicFactor: 0.0,
        roughnessFactor: 0.78
      }
    },
    glass: {
      name: 'Cristal ahumado',
      doubleSided: true,
      pbrMetallicRoughness: {
        baseColorFactor: [0.035, 0.07, 0.095, 0.22],
        metallicFactor: 0.0,
        roughnessFactor: 0.08
      },
      alphaMode: 'BLEND'
    },
    light: {
      name: 'Faro',
      ...dobleCara,
      pbrMetallicRoughness: {
        baseColorFactor: [1.0, 0.95, 0.82, 1],
        metallicFactor: 0.1,
        roughnessFactor: 0.12
      },
      emissiveFactor: [0.72, 0.9, 1.0],
      extensions: {
        KHR_materials_emissive_strength: { emissiveStrength: 5 }
      }
    },
    display: {
      name: 'Tablero',
      ...dobleCara,
      pbrMetallicRoughness: {
        baseColorFactor: [0.02, 0.03, 0.04, 1],
        metallicFactor: 0.2,
        roughnessFactor: 0.2
      },
      emissiveFactor: [0.08, 0.62, 0.78]
    },
    tail: {
      name: 'Piloto trasero',
      ...dobleCara,
      pbrMetallicRoughness: {
        baseColorFactor: [0.5, 0.02, 0.03, 1],
        metallicFactor: 0.1,
        roughnessFactor: 0.2
      },
      emissiveFactor: [0.9, 0.05, 0.06]
    },
    amber: {
      name: 'Intermitente',
      ...dobleCara,
      pbrMetallicRoughness: {
        baseColorFactor: [0.95, 0.45, 0.05, 1],
        metallicFactor: 0.1,
        roughnessFactor: 0.25
      },
      emissiveFactor: [1.0, 0.5, 0.05]
    },
    mirror: {
      name: 'Espejo',
      ...dobleCara,
      pbrMetallicRoughness: {
        baseColorFactor: [0.82, 0.85, 0.9, 1],
        metallicFactor: 1.0,
        roughnessFactor: 0.04
      }
    },
    plate: {
      name: 'Placa',
      ...dobleCara,
      pbrMetallicRoughness: {
        baseColorFactor: [0.86, 0.88, 0.86, 1],
        metallicFactor: 0.1,
        roughnessFactor: 0.55
      }
    }
  };
}

function createGlb({ nodes, paintColor }) {
  const materials = buildMaterials(paintColor);
  const materialNames = Object.keys(materials);
  const materialIndex = new Map(materialNames.map((name, index) => [name, index]));

  const json = {
    asset: { version: '2.0', generator: 'MotoStudio GLB Generator 3.0 · Three.js procedural' },
    extensionsUsed: ['KHR_materials_clearcoat', 'KHR_materials_emissive_strength'],
    scene: 0,
    scenes: [{ name: 'MotoStudio', nodes: [] }],
    nodes: [],
    meshes: [],
    materials: materialNames.map((name) => materials[name]),
    accessors: [],
    bufferViews: [],
    buffers: []
  };

  const binChunks = [];
  let binLength = 0;

  function appendBuffer(buffer, target) {
    const align = (4 - (binLength % 4)) % 4;
    if (align > 0) {
      binChunks.push(Buffer.alloc(align));
      binLength += align;
    }
    const byteOffset = binLength;
    binChunks.push(buffer);
    binLength += buffer.length;
    const view = { buffer: 0, byteOffset, byteLength: buffer.length };
    if (target) view.target = target;
    json.bufferViews.push(view);
    return json.bufferViews.length - 1;
  }

  function addAccessor(bufferView, componentType, count, type, min, max) {
    const accessor = { bufferView, componentType, count, type };
    if (min) accessor.min = min;
    if (max) accessor.max = max;
    json.accessors.push(accessor);
    return json.accessors.length - 1;
  }

  nodes.forEach((node) => {
    const groups = new Map();
    node.parts.forEach((part) => {
      if (!groups.has(part.material)) groups.set(part.material, []);
      groups.get(part.material).push(part);
    });

    const primitives = [];
    groups.forEach((parts, materialName) => {
      const positions = [];
      const normals = [];
      const uvs = [];
      const indices = [];
      parts.forEach((part) => {
        const offset = positions.length / 3;
        positions.push(...part.positions);
        normals.push(...part.normals);
        uvs.push(...part.uvs);
        part.indices.forEach((index) => indices.push(offset + index));
      });

      const positionArray = new Float32Array(positions);
      const normalArray = new Float32Array(normals);
      const uvArray = new Float32Array(uvs);
      const indexArray = new Uint32Array(indices);

      let min = [Infinity, Infinity, Infinity];
      let max = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < positions.length; i += 3) {
        for (let axis = 0; axis < 3; axis += 1) {
          min[axis] = Math.min(min[axis], positions[i + axis]);
          max[axis] = Math.max(max[axis], positions[i + axis]);
        }
      }
      const posView = appendBuffer(Buffer.from(positionArray.buffer), 34962);
      const posAccessor = addAccessor(posView, 5126, positions.length / 3, 'VEC3', min, max);
      const normalView = appendBuffer(Buffer.from(normalArray.buffer), 34962);
      const normalAccessor = addAccessor(normalView, 5126, normals.length / 3, 'VEC3');
      const uvView = appendBuffer(Buffer.from(uvArray.buffer), 34962);
      const uvAccessor = addAccessor(uvView, 5126, uvs.length / 2, 'VEC2');
      const indexView = appendBuffer(Buffer.from(indexArray.buffer), 34963);
      const indexAccessor = addAccessor(indexView, 5125, indices.length, 'SCALAR');

      primitives.push({
        attributes: { POSITION: posAccessor, NORMAL: normalAccessor, TEXCOORD_0: uvAccessor },
        indices: indexAccessor,
        material: materialIndex.get(materialName) ?? 0
      });
    });

    json.meshes.push({ name: node.name, primitives });
    json.nodes.push({ name: node.name, mesh: json.meshes.length - 1 });
    json.scenes[0].nodes.push(json.nodes.length - 1);
  });

  const binBuffer = Buffer.concat(binChunks);
  json.buffers.push({ byteLength: binBuffer.length });

  let jsonBuffer = Buffer.from(JSON.stringify(json), 'utf8');
  const jsonPadding = (4 - (jsonBuffer.length % 4)) % 4;
  if (jsonPadding > 0) jsonBuffer = Buffer.concat([jsonBuffer, Buffer.alloc(jsonPadding, 0x20)]);
  const binPadding = (4 - (binBuffer.length % 4)) % 4;
  const binPadded = binPadding > 0 ? Buffer.concat([binBuffer, Buffer.alloc(binPadding)]) : binBuffer;

  const totalLength = 12 + 8 + jsonBuffer.length + 8 + binPadded.length;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLength, 8);

  const jsonChunkHeader = Buffer.alloc(8);
  jsonChunkHeader.writeUInt32LE(jsonBuffer.length, 0);
  jsonChunkHeader.writeUInt32LE(0x4e4f534a, 4);

  const binChunkHeader = Buffer.alloc(8);
  binChunkHeader.writeUInt32LE(binPadded.length, 0);
  binChunkHeader.writeUInt32LE(0x004e4942, 4);

  return Buffer.concat([header, jsonChunkHeader, jsonBuffer, binChunkHeader, binPadded]);
}

/* ---------------------------------- Salida --------------------------------- */
async function main() {
  THREE = await import('three');
  const { validateGlbBuffer } = require('../src/services/glbService');

  const categories = [
    { key: 'naked', estilo: 'naked', paintColor: [0.84, 0.13, 0.22] },
    { key: 'sport', estilo: 'sport', paintColor: [0.18, 0.64, 0.31] },
    { key: 'turismo', estilo: 'turismo', paintColor: [0.1, 0.28, 0.68] },
    { key: 'adventure', estilo: 'adventure', paintColor: [0.55, 0.55, 0.55] },
    { key: 'cruiser', estilo: 'cruiser', paintColor: [0.29, 0.36, 0.23] },
    { key: 'enduro', estilo: 'enduro', paintColor: [0.85, 0.35, 0.1] }
  ];

  const variants = categories.map((categoria) => ({
    ...categoria,
    destinations: [
      `../storage/models/motostudio_${categoria.key}.glb`,
      `../../frontend/public/models/motostudio_${categoria.key}.glb`
    ]
  }));
  variants.push({
    key: 'demo',
    estilo: 'naked',
    paintColor: [0.16, 0.5, 0.42],
    destinations: ['../../frontend/public/models/motostudio_demo.glb']
  });

  variants.forEach((variant) => {
    const bike = buildBike({ paintColor: variant.paintColor, estilo: variant.estilo });
    const buffer = createGlb(bike);
    const summary = validateGlbBuffer(buffer);

    variant.destinations.forEach((destination) => {
      const absolute = path.resolve(__dirname, destination);
      fs.mkdirSync(path.dirname(absolute), { recursive: true });
      fs.writeFileSync(absolute, buffer);
      console.log(`[models] ${path.relative(process.cwd(), absolute)} (${buffer.length} bytes)`);
    });

    console.log(
      `[models] ${variant.key}: ${summary.meshCount} mallas, ${summary.nodeCount} nodos, BIN=${summary.hasBin}`
    );
  });
}

main().catch((error) => {
  console.error('[models] Error al generar los modelos:', error);
  process.exitCode = 1;
});