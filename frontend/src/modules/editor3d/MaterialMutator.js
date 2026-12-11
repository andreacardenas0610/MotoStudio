import { isValidHex } from '../../utils/validate';

const clamp01 = (valor) => Math.min(1, Math.max(0, Number(valor)));

// Piezas que en una moto real no se pintan: neumático, cristal, ópticas,
// tablero, espejo, placa y acero de freno/horquilla. El rin sí es pintable.
const MATERIALES_NO_PINTABLES = new Set([
  'Caucho',
  'Cristal ahumado',
  'Faro',
  'Tablero',
  'Piloto trasero',
  'Intermitente',
  'Espejo',
  'Placa',
  'Acero inoxidable',
  'Fibra de carbono'
]);

export function captureOriginalMaterials(root) {
  const originales = new Map();
  root.traverse((objeto) => {
    if (!objeto.isMesh) return;
    originales.set(objeto.uuid, {
      material: Array.isArray(objeto.material)
        ? objeto.material.map((material) => material.clone())
        : objeto.material.clone(),
      visible: objeto.visible
    });
  });
  return originales;
}

export function setMeshAppearance(mesh, apariencia) {
  if (!mesh?.isMesh || !apariencia) return false;
  const { colorHex, roughness, metalness, clearcoat } = apariencia;
  if (colorHex && !isValidHex(colorHex)) return false;

  const materiales = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  for (const material of materiales) {
    if (!material || MATERIALES_NO_PINTABLES.has(material.name)) continue;
    if (colorHex && material.color) material.color.set(colorHex);
    if ('roughness' in material) material.roughness = clamp01(roughness ?? 0.6);
    if ('metalness' in material) material.metalness = clamp01(metalness ?? 0.2);
    if ('clearcoat' in material) material.clearcoat = clamp01(clearcoat ?? 0);
    material.needsUpdate = true;
  }
  return true;
}

export function highlightMesh(mesh, activo) {
  if (!mesh?.isMesh) return;
  const materiales = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  materiales.forEach((material) => {
    if (!material) return;
    if ('emissive' in material) {
      if (activo && material.color) material.emissive.copy(material.color);
      else material.emissive.set('#000000');
      material.emissiveIntensity = activo ? 0.24 : 0;
    }
  });
}

export function restoreOriginalMaterials(root, originales) {
  if (!root || !originales) return;
  root.traverse((objeto) => {
    if (!objeto.isMesh) return;
    const original = originales.get(objeto.uuid);
    if (!original) return;
    objeto.material = Array.isArray(original.material)
      ? original.material.map((material) => material.clone())
      : original.material.clone();
    objeto.visible = original.visible;
  });
}

const MALLAS_ACCESORIOS_V1 = new Set([
  'alforjas',
  'cupula',
  'escape_deportivo',
  'defensas',
  'baul',
  'portaequipajes',
  'parabrisas_alto',
  'protector_carter'
]);

export function setAccessoryVisibility(root, accesoriosCompatibles, accesoriosActivos) {
  if (!root) return;
  const porMalla = new Map(accesoriosCompatibles.map((accesorio) => [accesorio.nombreMalla3d, accesorio]));
  const activos = new Set(accesoriosActivos);

  const resolverNombre = (objeto) => {
    let actual = objeto;
    while (actual) {
      if (actual.name && MALLAS_ACCESORIOS_V1.has(actual.name)) return actual.name;
      actual = actual.parent;
    }
    return objeto.name;
  };

  root.traverse((objeto) => {
    if (objeto === root) return;
    const nombre = resolverNombre(objeto);
    if (!MALLAS_ACCESORIOS_V1.has(nombre)) return;
    const accesorio = porMalla.get(nombre);
    objeto.visible = Boolean(accesorio) && activos.has(accesorio.id);
  });
}
