import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="ms-container" style={{ padding: '80px 0' }}>
      <div className="ms-empty" style={{ maxWidth: 560, margin: '0 auto' }}>
        <span
          aria-hidden="true"
          className="ms-text-gradient"
          style={{ fontSize: 72, fontWeight: 800, lineHeight: 1 }}
        >
          404
        </span>
        <h1 style={{ fontSize: 24, margin: '14px 0 8px' }}>Esta ruta no existe</h1>
        <p style={{ color: 'var(--muted)', margin: '0 0 22px', lineHeight: 1.7 }}>
          La página que buscas pudo haberse movido o nunca existió. Vuelve al inicio o sigue
          explorando el catálogo de motocicletas.
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/" className="ms-btn ms-btn-primary">
            Volver al inicio
          </Link>
          <Link to="/catalogo" className="ms-btn ms-btn-secondary">
            Ver catálogo
          </Link>
        </div>
      </div>
    </div>
  );
}
