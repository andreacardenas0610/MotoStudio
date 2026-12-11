import { useEffect, useMemo, useRef, useState } from 'react';
import { buildFallbackModel, loadGlb, prepareModel } from './ModelLoader';
import {
  highlightMesh,
  setAccessoryVisibility,
  setMeshAppearance
} from './MaterialMutator';
import { disposeObject3D } from './SceneManager';

function resolverNombreMalla(objeto, nombres) {
  let actual = objeto;
  while (actual) {
    if (actual.name && nombres.has(actual.name)) return actual.name;
    actual = actual.parent;
  }
  return objeto.name;
}

export function MotoModel({
  modeloUrl,
  componentes,
  personalizacion,
  accesoriosCompatibles,
  accesoriosActivos,
  componentesSeleccionadosIds,
  onSelectComponente,
  onPiezaBloqueada,
  onProgreso,
  onListo,
  onFallo,
  onErrorMaterial,
  intento = 0
}) {
  const [objeto, setObjeto] = useState(null);
  const [usaRespaldo, setUsaRespaldo] = useState(false);
  const objetoRef = useRef(null);

  const nombresConocidos = useMemo(
    () =>
      new Set([
        ...componentes.map((componente) => componente.nombreMalla),
        ...accesoriosCompatibles.map((accesorio) => accesorio.nombreMalla3d)
      ]),
    [componentes, accesoriosCompatibles]
  );

  useEffect(() => {
    let cancelado = false;
    setObjeto(null);
    setUsaRespaldo(false);
    onProgreso?.(0);

    const usarRespaldo = (motivo) => {
      if (cancelado) return;
      const respaldo = prepareModel(buildFallbackModel());
      objetoRef.current = respaldo;
      setObjeto(respaldo);
      setUsaRespaldo(true);
      onProgreso?.(100);
      onListo?.({ respaldo: true });
      onFallo?.(motivo || 'No se pudo descargar el modelo 3D del vehículo.');
    };

    if (!modeloUrl) {
      usarRespaldo('Este vehículo no tiene un archivo .glb registrado.');
      return () => {
        cancelado = true;
      };
    }

    loadGlb(modeloUrl, {
      onProgress: (porcentaje) => {
        if (!cancelado) onProgreso?.(porcentaje);
      }
    })
      .then((modelo) => {
        if (cancelado) {
          disposeObject3D(modelo);
          return;
        }
        objetoRef.current = modelo;
        setObjeto(modelo);
        onProgreso?.(100);
        onListo?.({ respaldo: false });
      })
      .catch((error) => {
        usarRespaldo(
          `No fue posible cargar el archivo .glb (${error?.message || 'error de red'}).`
        );
      });

    return () => {
      cancelado = true;
    };
  }, [modeloUrl, intento]);

  useEffect(() => {
    return () => {
      if (objetoRef.current) disposeObject3D(objetoRef.current);
    };
  }, []);

  useEffect(() => {
    if (!objeto) return;
    try {
      objeto.traverse((nodo) => {
        if (!nodo.isMesh) return;
        const nombre = resolverNombreMalla(nodo, nombresConocidos);
        const componente = componentes.find((item) => item.nombreMalla === nombre);
        if (!componente) return;
        // Las piezas no editables conservan cromados, aluminio y gomas del GLB.
        if (!componente.editable) return;

        const personalizado = personalizacion[componente.id];
        const apariencia = personalizado
          ? {
              colorHex: personalizado.colorHex,
              roughness: personalizado.roughness,
              metalness: personalizado.metalness,
              clearcoat: personalizado.clearcoat
            }
          : {
              colorHex: componente.colorBaseHex,
              roughness: componente.roughness,
              metalness: componente.metalness,
              clearcoat: componente.clearcoat
            };
        const aplicado = setMeshAppearance(nodo, apariencia);
        if (!aplicado && personalizado) {
          onErrorMaterial?.('El color aplicado no es un hexadecimal válido.');
        }
        highlightMesh(nodo, componentesSeleccionadosIds.includes(componente.id));
      });

      setAccessoryVisibility(objeto, accesoriosCompatibles, accesoriosActivos);
    } catch (error) {
      onErrorMaterial?.(error.message || 'No se pudo aplicar el material al modelo.');
    }
  }, [
    objeto,
    componentes,
    personalizacion,
    accesoriosCompatibles,
    accesoriosActivos,
    componentesSeleccionadosIds,
    nombresConocidos,
    onErrorMaterial
  ]);

  if (!objeto) return null;

  const manejarSeleccion = (event) => {
    event.stopPropagation();
    const nombre = resolverNombreMalla(event.object, nombresConocidos);
    const componente = componentes.find((item) => item.nombreMalla === nombre);
    if (!componente) return;
    if (!componente.editable) {
      onPiezaBloqueada?.(componente);
      return;
    }
    onSelectComponente?.(componente.id, event.ctrlKey || event.metaKey);
  };

  return (
    <primitive
      object={objeto}
      onPointerDown={manejarSeleccion}
      onPointerOver={(event) => {
        event.stopPropagation();
        const nombre = resolverNombreMalla(event.object, nombresConocidos);
        const componente = componentes.find((item) => item.nombreMalla === nombre);
        document.body.style.cursor = componente?.editable ? 'pointer' : 'default';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'default';
      }}
      userData={{ usaRespaldo }}
    />
  );
}
