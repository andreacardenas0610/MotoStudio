import { createBrowserRouter } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';
import { AdminLayout } from '../layouts/AdminLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { AdminRoute } from './AdminRoute';
import { InicioPage } from '../pages/InicioPage';
import { CatalogoPage } from '../pages/CatalogoPage';
import { EditorPage } from '../pages/EditorPage';
import { MisDisenosPage } from '../pages/MisDisenosPage';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { RecoverPasswordPage } from '../pages/RecoverPasswordPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { AdminResumenPage } from '../pages/admin/AdminResumenPage';
import { AdminVehiculosPage } from '../pages/admin/AdminVehiculosPage';
import { AdminCatalogosPage } from '../pages/admin/AdminCatalogosPage';
import { AdminComponentesPage } from '../pages/admin/AdminComponentesPage';
import { AdminAccesoriosPage } from '../pages/admin/AdminAccesoriosPage';

export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: <InicioPage /> },
      { path: '/catalogo', element: <CatalogoPage /> },
      { path: '/editor', element: <EditorPage /> },
      { path: '/editor/:vehiculoId', element: <EditorPage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/registro', element: <RegisterPage /> },
      { path: '/recuperar-contrasena', element: <RecoverPasswordPage /> },
      {
        element: <ProtectedRoute />,
        children: [{ path: '/mis-disenos', element: <MisDisenosPage /> }]
      },
      { path: '*', element: <NotFoundPage /> }
    ]
  },
  {
    path: '/admin',
    element: <AdminRoute />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { index: true, element: <AdminResumenPage /> },
          { path: 'vehiculos', element: <AdminVehiculosPage /> },
          { path: 'catalogos', element: <AdminCatalogosPage /> },
          { path: 'componentes', element: <AdminComponentesPage /> },
          { path: 'accesorios', element: <AdminAccesoriosPage /> }
        ]
      }
    ]
  }
]);
