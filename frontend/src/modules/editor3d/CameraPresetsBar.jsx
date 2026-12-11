import { CAMERA_PRESETS, ORDEN_CAMARAS } from './CameraRig';

export function CameraPresetsBar({ preset, onCambiar, deshabilitado }) {
  return (
    <div className="ms-camera-bar" role="group" aria-label="Vistas de cámara predeterminadas">
      {ORDEN_CAMARAS.map((clave) => (
        <button
          key={clave}
          type="button"
          className={`ms-camera-btn${preset === clave ? ' is-active' : ''}`}
          onClick={() => onCambiar(clave)}
          aria-pressed={preset === clave}
          disabled={deshabilitado}
        >
          {CAMERA_PRESETS[clave].etiqueta}
        </button>
      ))}
    </div>
  );
}
