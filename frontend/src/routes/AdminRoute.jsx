import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { FullPageSpinner } from '../components/Spinner';

export function AdminRoute() {
  const { autenticado, esAdmin, cargando } = useAuth();

  if (cargando) return <FullPageSpinner label="Verificando permisos…" />;
  if (!autenticado) return <Navigate to="/login" replace state={{ from: '/admin' }} />;
  if (!esAdmin) {
    return (
      <div className="ms-container" style={{ padding: '70px 0' }}>
        <div className="ms-empty">
          <div aria-hidden="true" style={{ fontSize: 34, marginBottom: 12 }}>
            ⛔
          </div>
          <h1 style={{ fontSize: 22, margin: '0 0 8px' }}>Acceso restringido</h1>
          <p style={{ color: 'var(--muted)', margin: '0 0 18px' }}>
            Esta sección solo está disponible para usuarios con rol Administrador.
          </p>
          <a className="ms-btn ms-btn-primary" href="/">
            Volver al inicio
          </a>
        </div>
      </div>
    );
  }
  return <Outlet />;
}
