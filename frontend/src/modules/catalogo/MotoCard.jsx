import { Link } from 'react-router-dom';
import { useState } from 'react';

export function MotoCard({ vehiculo }) {
  const [imagenFallida, setImagenFallida] = useState(false);

  return (
    <article className="ms-card ms-hover-lift ms-moto-card">
      <div className="ms-moto-media">
        {!imagenFallida && vehiculo.imagenPortada ? (
          <img
            src={vehiculo.imagenPortada}
            alt={`${vehiculo.marca.nombre} ${vehiculo.modelo}`}
            loading="lazy"
            onError={() => setImagenFallida(true)}
          />
        ) : (
          <div className="ms-moto-placeholder" aria-hidden="true">
            {vehiculo.modelo?.slice(0, 2).toUpperCase()}
          </div>
        )}
        <span className="ms-badge ms-badge-accent" style={{ position: 'absolute', top: 12, left: 12 }}>
          {vehiculo.categoria.nombre}
        </span>
      </div>
      <div className="ms-moto-body">
        <p className="ms-moto-brand">
          {vehiculo.marca.nombre} · {vehiculo.anio}
        </p>
        <h3 className="ms-moto-title">{vehiculo.modelo}</h3>
        <p className="ms-moto-desc">{vehiculo.descripcion}</p>
        <div className="ms-moto-footer">
          <span className="ms-badge ms-badge-muted">
            {vehiculo.modelo3d ? 'Modelo 3D listo' : 'Sin modelo 3D'}
          </span>
          <Link to={`/editor/${vehiculo.id}`} className="ms-btn ms-btn-primary ms-btn-sm">
            Personalizar
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
