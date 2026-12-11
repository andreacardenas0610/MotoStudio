import { Link } from 'react-router-dom';
import { useState } from 'react';
import { formatDate } from '../../utils/format';

export function DisenoCard({ diseno, onRenombrar, onEliminar }) {
  const [imagenFallida, setImagenFallida] = useState(false);

  return (
    <article className="ms-card ms-diseno-card">
      <div className="ms-diseno-media">
        {!imagenFallida && diseno.imagenPortada ? (
          <img
            src={diseno.imagenPortada}
            alt={`${diseno.marcaNombre} ${diseno.modelo}`}
            loading="lazy"
            onError={() => setImagenFallida(true)}
          />
        ) : (
          <div className="ms-moto-placeholder" aria-hidden="true">
            {diseno.modelo?.slice(0, 2).toUpperCase()}
          </div>
        )}
        <span className="ms-badge ms-badge-info" style={{ position: 'absolute', top: 12, left: 12 }}>
          {diseno.categoriaNombre}
        </span>
      </div>

      <div className="ms-diseno-body">
        <p className="ms-moto-brand">
          {diseno.marcaNombre} {diseno.modelo} · {diseno.anio}
        </p>
        <h3 className="ms-moto-title">{diseno.nombreDiseno}</h3>
        <div className="ms-diseno-stats">
          <span>{diseno.totalPiezas} piezas</span>
          <span>{diseno.totalAccesorios} accesorios</span>
          <span>Editado {formatDate(diseno.actualizadoEn)}</span>
        </div>

        <div className="ms-diseno-actions">
          <Link to={`/editor/${diseno.vehiculoId}?diseno=${diseno.id}`} className="ms-btn ms-btn-primary ms-btn-sm">
            Abrir en editor
          </Link>
          <button
            type="button"
            className="ms-btn ms-btn-ghost ms-btn-sm"
            onClick={() => onRenombrar(diseno)}
          >
            Renombrar
          </button>
          <button
            type="button"
            className="ms-btn ms-btn-danger ms-btn-sm"
            onClick={() => onEliminar(diseno)}
          >
            Eliminar
          </button>
        </div>
      </div>
    </article>
  );
}
