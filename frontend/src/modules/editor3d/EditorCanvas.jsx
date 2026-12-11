import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState
} from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SceneCanvas } from './SceneCanvas';
import { MotoModel } from './MotoModel';
import { CameraPresetsBar } from './CameraPresetsBar';
import { ViewerErrorOverlay } from './ViewerErrorOverlay';
import { CAMERA_PRESETS } from './CameraRig';
import { exportCanvasImage } from './SceneManager';

function CameraDirector({ preset, controlsRef, animandoRef }) {
  const { camera } = useThree();
  const destinoRef = useRef(null);

  useEffect(() => {
    const presetActual = CAMERA_PRESETS[preset] || CAMERA_PRESETS.general;
    destinoRef.current = {
      posicion: new THREE.Vector3(...presetActual.posicion),
      objetivo: new THREE.Vector3(...presetActual.objetivo)
    };
    animandoRef.current = true;
  }, [preset, animandoRef]);

  useFrame(() => {
    const destino = destinoRef.current;
    const controls = controlsRef.current;
    if (!destino || !controls || !animandoRef.current) return;

    const llego =
      camera.position.distanceTo(destino.posicion) < 0.02 &&
      controls.target.distanceTo(destino.objetivo) < 0.02;

    if (llego) {
      destinoRef.current = null;
      return;
    }

    camera.position.lerp(destino.posicion, 0.1);
    controls.target.lerp(destino.objetivo, 0.14);
    controls.update();
  });

  return null;
}

export const EditorCanvas = forwardRef(function EditorCanvas(
  {
    vehiculo,
    personalizacion,
    accesoriosActivos,
    componentesSeleccionadosIds,
    onSelectComponente,
    onPiezaBloqueada
  },
  ref
) {
  const glRef = useRef(null);
  const controlsRef = useRef(null);
  const animandoRef = useRef(false);
  const [preset, setPreset] = useState('general');
  const [progreso, setProgreso] = useState(0);
  const [listo, setListo] = useState(false);
  const [fallo, setFallo] = useState(null);
  const [errorMaterial, setErrorMaterial] = useState(null);
  const [intento, setIntento] = useState(0);

  useImperativeHandle(ref, () => ({
    descargarImagen: (formato) =>
      exportCanvasImage(
        glRef.current,
        formato,
        `motostudio-${vehiculo?.marca?.nombre || ''}-${vehiculo?.modelo || 'diseno'}`
      ),
    reiniciarCamara: () => setPreset('general')
  }));

  const reintentar = () => {
    setFallo(null);
    setListo(false);
    setProgreso(0);
    setErrorMaterial(null);
    setIntento((valor) => valor + 1);
  };

  const cambiarPreset = (clave) => {
    animandoRef.current = true;
    setPreset(clave);
  };

  return (
    <div className="ms-canvas-wrap">
      <SceneCanvas
        controlsRef={controlsRef}
        cameraPosition={CAMERA_PRESETS[preset]?.posicion}
        onCreated={(gl) => {
          glRef.current = gl;
        }}
        onControlsStart={() => {
          animandoRef.current = false;
        }}
      >
        <CameraDirector preset={preset} controlsRef={controlsRef} animandoRef={animandoRef} />
        <MotoModel
          modeloUrl={vehiculo?.modelo3d?.url || null}
          componentes={vehiculo?.componentes || []}
          personalizacion={personalizacion}
          accesoriosCompatibles={vehiculo?.accesorios || []}
          accesoriosActivos={accesoriosActivos}
          componentesSeleccionadosIds={componentesSeleccionadosIds}
          onSelectComponente={onSelectComponente}
          onPiezaBloqueada={onPiezaBloqueada}
          onProgreso={setProgreso}
          onListo={() => setListo(true)}
          onFallo={(mensaje) => setFallo(mensaje)}
          onErrorMaterial={setErrorMaterial}
          intento={intento}
        />
      </SceneCanvas>

      {!listo && (
        <div className="ms-viewer-loading" role="status" aria-live="polite">
          <div className="ms-viewer-loading-card">
            <div className="ms-progress-track">
              <div className="ms-progress-fill" style={{ width: `${Math.min(progreso, 100)}%` }} />
            </div>
            <span>Cargando modelo 3D… {progreso > 0 ? `${progreso}%` : ''}</span>
          </div>
        </div>
      )}

      {fallo && (
        <ViewerErrorOverlay mensaje={fallo} onReintentar={reintentar} reintentando={false} />
      )}

      {errorMaterial && (
        <div className="ms-viewer-toast" role="alert">
          <span>{errorMaterial} Se conservó la última apariencia válida.</span>
          <button type="button" aria-label="Cerrar aviso" onClick={() => setErrorMaterial(null)}>
            ×
          </button>
        </div>
      )}

      <div className="ms-canvas-topline">
        <span className="ms-badge ms-badge-accent">
          {vehiculo?.marca?.nombre} {vehiculo?.modelo}
        </span>
        <span className="ms-canvas-hint">Clic para seleccionar · Ctrl/Cmd para seleccionar varias</span>
      </div>

      <CameraPresetsBar preset={preset} onCambiar={cambiarPreset} deshabilitado={!listo} />

      <p className="ms-canvas-footnote">
        Arrastra para rotar · Rueda para acercar · Ctrl/Cmd + clic para seleccionar varias piezas
      </p>
    </div>
  );
});
