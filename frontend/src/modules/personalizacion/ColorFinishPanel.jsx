import { useEffect, useState } from 'react';
import { isValidHex } from '../../utils/validate';

export function ColorFinishPanel({
  componente,
  componentes,
  colores,
  acabados,
  estado,
  colorSeleccionadoId,
  aplicandoColor,
  onColor,
  onColorPersonalizado,
  onAcabado
}) {
  const hexActual = estado?.colorHex || '#111111';
  const [hexPersonalizado, setHexPersonalizado] = useState(hexActual);

  useEffect(() => {
    setHexPersonalizado(hexActual);
  }, [hexActual]);

  if (!componente || !componentes.length) {
    return (
      <details className="ms-panel-section ms-panel-disclosure" open>
        <summary className="ms-panel-heading">
          <h2>Color y acabado</h2>
          <span className="ms-badge ms-badge-muted">Sin selección</span>
        </summary>
        <div className="ms-panel-disclosure-content">
          <p className="ms-panel-hint">
            Selecciona una o varias piezas editables para comenzar a personalizar.
          </p>
        </div>
      </details>
    );
  }

  const hexValido = isValidHex(hexPersonalizado);
  const multiples = componentes.length > 1;
  const destino = multiples
    ? `las ${componentes.length} piezas seleccionadas`
    : componente.etiquetaVisible.toLowerCase();

  return (
    <details className="ms-panel-section ms-panel-disclosure" aria-labelledby="panel-color" open>
      <summary className="ms-panel-heading">
        <h2 id="panel-color">Color y acabado</h2>
        <span className="ms-badge ms-badge-info">
          {multiples ? `${componentes.length} piezas` : componente.etiquetaVisible}
        </span>
      </summary>

      <div className="ms-panel-disclosure-content">
        <div className="ms-current-material">
          <span className="ms-swatch-dot ms-swatch-lg" style={{ background: estado.colorHex }} />
          <div>
            <strong>{estado.colorHex.toUpperCase()}</strong>
            <small>
              {multiples ? `Referencia: ${componente.etiquetaVisible} · ` : ''}
              Acabado actual: {estado.acabadoNombre}
            </small>
          </div>
        </div>

        {multiples && (
          <p className="ms-panel-hint">
            Los valores mostrados corresponden a {componente.etiquetaVisible.toLowerCase()}. Cada
            cambio se aplicará a todas las piezas marcadas.
          </p>
        )}

        <h3 className="ms-panel-subtitle">Paleta de colores</h3>
        <div className="ms-swatch-grid" role="group" aria-label="Colores disponibles">
          {colores.map((color) => (
            <button
              key={color.id}
              type="button"
              className={`ms-swatch-btn${colorSeleccionadoId === color.id ? ' is-active' : ''}`}
              style={{ '--swatch-color': color.codigoHex }}
              onClick={() => onColor(color)}
              title={`${color.nombre} (${color.codigoHex})`}
              aria-label={`Aplicar color ${color.nombre}`}
              aria-pressed={colorSeleccionadoId === color.id}
            >
              <span style={{ background: color.codigoHex }} aria-hidden="true" />
              <small>{color.nombre}</small>
            </button>
          ))}
        </div>

        <h3 className="ms-panel-subtitle">Crea tu propio color</h3>
        <div className="ms-custom-color">
          <input
            type="color"
            className="ms-custom-color-picker"
            value={hexValido ? hexPersonalizado.toLowerCase() : hexActual.toLowerCase()}
            onChange={(event) => setHexPersonalizado(event.target.value.toUpperCase())}
            aria-label="Selector de color personalizado"
          />
          <input
            type="text"
            className="ms-input ms-custom-color-text"
            value={hexPersonalizado}
            maxLength={7}
            onChange={(event) => setHexPersonalizado(event.target.value.trim().toUpperCase())}
            spellCheck={false}
            aria-label="Código hexadecimal del color"
            aria-invalid={!hexValido}
          />
          <button
            type="button"
            className="ms-btn ms-btn-secondary ms-btn-sm"
            onClick={() => onColorPersonalizado?.(hexPersonalizado)}
            disabled={!hexValido || aplicandoColor}
          >
            {aplicandoColor ? 'Aplicando…' : 'Aplicar'}
          </button>
        </div>
        <p className="ms-panel-hint">
          Elige cualquier tono en el selector o escribe su código hexadecimal (#RRGGBB). Se aplicará
          a {destino}.
        </p>

        <h3 className="ms-panel-subtitle">Acabado de superficie</h3>
        <div className="ms-finish-list" role="group" aria-label="Acabados disponibles">
          {acabados.map((acabado) => (
            <button
              key={acabado.id}
              type="button"
              className={`ms-finish-chip${estado.acabadoId === acabado.id ? ' is-active' : ''}`}
              onClick={() => onAcabado(acabado)}
              aria-pressed={estado.acabadoId === acabado.id}
            >
              <strong>{acabado.nombre}</strong>
              <small>
                Rugosidad {Number(acabado.roughness).toFixed(2)} · Metal {Number(acabado.metalness).toFixed(2)}
              </small>
            </button>
          ))}
        </div>
      </div>
    </details>
  );
}
