export function ViewerErrorOverlay({ mensaje, onReintentar, reintentando }) {
  return (
    <div className="ms-viewer-error" role="alert">
      <div className="ms-viewer-error-card">
        <span className="ms-viewer-error-icon" aria-hidden="true">
          ⚠
        </span>
        <div>
          <strong>No pudimos cargar el modelo original</strong>
          <p>{mensaje}</p>
          <p className="ms-viewer-error-hint">
            Mientras tanto se muestra un modelo de respaldo para que puedas seguir probando la
            personalización.
          </p>
        </div>
        <button
          type="button"
          className="ms-btn ms-btn-secondary ms-btn-sm"
          onClick={onReintentar}
          disabled={reintentando}
        >
          {reintentando ? 'Reintentando…' : 'Reintentar carga'}
        </button>
      </div>
    </div>
  );
}
