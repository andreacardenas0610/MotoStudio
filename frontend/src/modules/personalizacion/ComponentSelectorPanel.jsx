export function ComponentSelectorPanel({
  componentes,
  bloqueadas,
  seleccionadosIds,
  onSeleccionar,
  onSeleccionarTodos,
  onLimpiarSeleccion,
  estadoPieza
}) {
  const seleccionados = new Set(seleccionadosIds);

  return (
    <section className="ms-panel-section" aria-labelledby="panel-piezas">
      <div className="ms-panel-heading">
        <h2 id="panel-piezas">Piezas editables</h2>
        <span className="ms-badge ms-badge-muted">
          {seleccionadosIds.length}/{componentes.length}
        </span>
      </div>
      <p className="ms-panel-hint">
        Marca una o varias piezas para modificarlas juntas. En el modelo, usa Ctrl o Cmd para sumar
        piezas a la selección.
      </p>

      <div className="ms-selection-actions" role="group" aria-label="Acciones de selección">
        <button
          type="button"
          className="ms-btn ms-btn-ghost ms-btn-sm"
          onClick={onSeleccionarTodos}
          disabled={seleccionadosIds.length === componentes.length}
        >
          Seleccionar todas
        </button>
        <button
          type="button"
          className="ms-btn ms-btn-ghost ms-btn-sm"
          onClick={onLimpiarSeleccion}
          disabled={seleccionadosIds.length === 0}
        >
          Limpiar
        </button>
      </div>

      <div className="ms-component-list" role="group" aria-label="Selección de piezas editables">
        {componentes.map((componente) => {
          const estado = estadoPieza(componente);
          const seleccionada = seleccionados.has(componente.id);
          return (
            <button
              key={componente.id}
              type="button"
              className={`ms-component-item${seleccionada ? ' is-active' : ''}`}
              onClick={() => onSeleccionar(componente.id, true)}
              aria-pressed={seleccionada}
            >
              <span
                className={`ms-selection-check${seleccionada ? ' is-checked' : ''}`}
                aria-hidden="true"
              />
              <span
                className="ms-swatch-dot"
                style={{ background: estado.colorHex }}
                aria-hidden="true"
              />
              <span className="ms-component-meta">
                <strong>{componente.etiquetaVisible}</strong>
                <small>
                  {componente.nombreMalla} · {estado.acabadoNombre}
                </small>
              </span>
              {estado.personalizado && <span className="ms-badge ms-badge-accent">Editada</span>}
            </button>
          );
        })}
      </div>

      {bloqueadas.length > 0 && (
        <details className="ms-locked-parts">
          <summary>Piezas bloqueadas ({bloqueadas.length})</summary>
          <ul>
            {bloqueadas.map((componente) => (
              <li key={componente.id}>
                <span aria-hidden="true">🔒</span> {componente.etiquetaVisible}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
