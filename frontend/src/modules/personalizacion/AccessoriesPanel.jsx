export function AccessoriesPanel({ accesorios, activos, onAlternar }) {
  return (
    <details className="ms-panel-section ms-panel-disclosure" aria-labelledby="panel-accesorios">
      <summary className="ms-panel-heading">
        <h2 id="panel-accesorios">Accesorios compatibles</h2>
        <span className="ms-badge ms-badge-muted">{activos.length}/{accesorios.length}</span>
      </summary>

      <div className="ms-panel-disclosure-content">
        <p className="ms-panel-hint">
          Solo se muestran los accesorios registrados como compatibles con esta motocicleta. Se
          instalan en el vehículo completo, independientemente de las piezas seleccionadas.
        </p>

        {accesorios.length === 0 && (
          <p className="ms-panel-hint">Esta motocicleta no tiene accesorios compatibles cargados.</p>
        )}

        <div className="ms-accessory-list">
          {accesorios.map((accesorio) => {
            const activo = activos.includes(accesorio.id);
            return (
              <div key={accesorio.id} className={`ms-accessory-row${activo ? ' is-active' : ''}`}>
                <div className="ms-accessory-meta">
                  <strong>{accesorio.nombre}</strong>
                  <small>
                    {accesorio.tipo} · {accesorio.nombreMalla3d}
                  </small>
                  {accesorio.descripcion && <p>{accesorio.descripcion}</p>}
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={activo}
                  aria-label={`${activo ? 'Quitar' : 'Añadir'} ${accesorio.nombre}`}
                  className={`ms-switch${activo ? ' is-on' : ''}`}
                  onClick={() => onAlternar(accesorio.id)}
                >
                  <span className="ms-switch-knob" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </details>
  );
}
