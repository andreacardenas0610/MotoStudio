import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { FullPageSpinner } from '../components/Spinner';

export function ProtectedRoute() {
  const { autenticado, cargando } = useAuth();
  const location = useLocation();

  if (cargando) return <FullPageSpinner label="Verificando sesión…" />;
  if (!autenticado) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }
  return <Outlet />;
}
