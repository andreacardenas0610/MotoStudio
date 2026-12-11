import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export function prepareModel(root) {
  root.traverse((objeto) => {
    if (!objeto.isMesh) return;
    const materiales = Array.isArray(objeto.material) ? objeto.material : [objeto.material];
    const esVidrio = materiales.some((material) => material?.name === 'Cristal ahumado');
    objeto.castShadow = !esVidrio;
    objeto.receiveShadow = true;
    objeto.material = Array.isArray(objeto.material)
      ? objeto.material.map((material) => material.clone())
      : objeto.material.clone();
  });

  const caja = new THREE.Box3().setFromObject(root);
  const tamano = new THREE.Vector3();
  caja.getSize(tamano);
  const dimensionMayor = Math.max(tamano.x, tamano.y, tamano.z) || 1;
  const escala = 3.4 / dimensionMayor;
  root.scale.setScalar(escala);

  const cajaEscalada = new THREE.Box3().setFromObject(root);
  const centro = new THREE.Vector3();
  cajaEscalada.getCenter(centro);
  root.position.x -= centro.x;
  root.position.z -= centro.z;
  root.position.y -= cajaEscalada.min.y;

  return root;
}

export function loadGlb(url, { onProgress } = {}) {
  return new Promise((resolve, reject) => {
    const cargador = new GLTFLoader();
    cargador.load(
      url,
      (gltf) => {
        try {
          resolve(prepareModel(gltf.scene));
        } catch (error) {
          reject(error);
        }
      },
      (evento) => {
        if (evento?.total) {
          onProgress?.(Math.min(100, Math.round((evento.loaded / evento.total) * 100)));
        } else if (evento?.loaded) {
          onProgress?.(Math.min(95, Math.round(evento.loaded / 1024)));
        }
      },
      (error) => reject(error)
    );
  });
}

function materialEstandar(color, { roughness = 0.6, metalness = 0.2, clearcoat, name = '' } = {}) {
  const material = new THREE.MeshStandardMaterial({ color, roughness, metalness });
  material.name = name;
  if (typeof clearcoat === 'number') {
    material.clearcoat = clearcoat;
  }
  return material;
}

function malla(nombre, geometria, material, posicion, rotacion) {
  const objeto = new THREE.Mesh(geometria, material);
  objeto.name = nombre;
  objeto.position.set(...posicion);
  if (rotacion) objeto.rotation.set(...rotacion);
  objeto.castShadow = true;
  objeto.receiveShadow = true;
  return objeto;
}

/**
 * Modelo de respaldo construido con geometría procedural. Se usa si el .glb
 * del vehículo no está disponible, de modo que el editor nunca queda en blanco.
 * Los nombres de malla coinciden con la tabla `componente`.
 */
export function buildFallbackModel() {
  const grupo = new THREE.Group();
  grupo.name = 'modelo-respaldo';

  const pintura = materialEstandar('#d7263d', { roughness: 0.32, metalness: 0.35, clearcoat: 0.6, name: 'Pintura' });
  const caucho = materialEstandar('#10151b', { roughness: 0.92, metalness: 0.05, name: 'Caucho' });
  const metal = materialEstandar('#8a95a3', { roughness: 0.38, metalness: 0.85, name: 'Aluminio' });
  const metalOscuro = materialEstandar('#3d4a58', { roughness: 0.55, metalness: 0.7, name: 'Metal oscuro' });
  const cuero = materialEstandar('#171d24', { roughness: 0.85, metalness: 0.1, name: 'Cuero sintético' });
  const cromo = materialEstandar('#c9d2dc', { roughness: 0.18, metalness: 1, clearcoat: 0.8, name: 'Cromo' });
  const vidrio = new THREE.MeshPhysicalMaterial({
    color: '#9fc3d8',
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.35
  });
  vidrio.name = 'Cristal ahumado';
  const faro = new THREE.MeshStandardMaterial({
    color: '#fff2d6',
    emissive: '#ffe6b0',
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.1
  });
  faro.name = 'Faro';

  const rueda = (nombre, z) => {
    const toro = new THREE.TorusGeometry(0.42, 0.11, 18, 48);
    const llanta = malla(nombre, toro, caucho, [0, 0.53, z], [0, Math.PI / 2, 0]);
    grupo.add(llanta);
    const rin = malla(
      `${nombre}_rin`,
      new THREE.CylinderGeometry(0.27, 0.27, 0.08, 28),
      metalOscuro,
      [0, 0.53, z],
      [0, 0, Math.PI / 2]
    );
    grupo.add(rin);
  };

  rueda('llanta_delantera', 0.88);
  rueda('llanta_trasera', -0.88);

  grupo.add(
    malla('motor', new THREE.BoxGeometry(0.46, 0.48, 0.52), metalOscuro, [0, 0.52, -0.02])
  );
  grupo.add(
    malla('tanque', new THREE.CapsuleGeometry(0.24, 0.4, 6, 16), pintura, [0, 0.88, 0.18], [0, 0, Math.PI / 2])
  );
  grupo.add(malla('carenado', new THREE.BoxGeometry(0.4, 0.28, 0.42), pintura, [0, 0.82, 0.66]));
  grupo.add(malla('asiento', new THREE.BoxGeometry(0.36, 0.13, 0.62), cuero, [0, 0.98, -0.28]));
  grupo.add(
    malla('guardabarro_delantero', new THREE.BoxGeometry(0.3, 0.08, 0.46), caucho, [0, 0.98, 0.9])
  );
  grupo.add(
    malla('guardabarro_trasero', new THREE.BoxGeometry(0.3, 0.08, 0.42), caucho, [0, 0.92, -0.92])
  );
  grupo.add(
    malla('manubrio', new THREE.CylinderGeometry(0.035, 0.035, 0.72, 12), metal, [0, 1.14, 0.62], [0, 0, Math.PI / 2])
  );
  grupo.add(
    malla('horquilla', new THREE.CylinderGeometry(0.045, 0.045, 0.78, 12), metal, [0, 0.82, 0.78], [0.32, 0, 0])
  );
  grupo.add(
    malla('escape', new THREE.CylinderGeometry(0.075, 0.095, 0.78, 14), cromo, [0.28, 0.4, -0.55], [Math.PI / 2.15, 0, 0])
  );
  grupo.add(malla('faro', new THREE.SphereGeometry(0.13, 20, 20), faro, [0, 0.98, 0.98]));
  grupo.add(
    malla('espejos', new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8), metal, [0, 1.28, 0.6], [0, 0, Math.PI / 2])
  );

  const alforjas = malla('alforjas', new THREE.BoxGeometry(0.78, 0.34, 0.42), cuero, [0, 0.62, -0.78]);
  alforjas.visible = false;
  grupo.add(alforjas);

  const cupula = malla('cupula', new THREE.BoxGeometry(0.42, 0.4, 0.05), vidrio, [0, 1.12, 0.92], [-0.28, 0, 0]);
  cupula.visible = false;
  grupo.add(cupula);

  const escapeDeportivo = malla(
    'escape_deportivo',
    new THREE.CylinderGeometry(0.07, 0.1, 0.9, 14),
    cromo,
    [-0.3, 0.46, -0.5],
    [Math.PI / 2.1, 0, 0]
  );
  escapeDeportivo.visible = false;
  grupo.add(escapeDeportivo);

  const defensas = malla('defensas', new THREE.TorusGeometry(0.36, 0.035, 10, 32), metalOscuro, [0, 0.7, 0.5], [0, Math.PI / 2, 0]);
  defensas.visible = false;
  grupo.add(defensas);

  return grupo;
}

export { THREE };
