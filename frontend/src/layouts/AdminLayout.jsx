import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useEditor3D } from '../context/EditorContext';
import { ModalConfirmacion } from '../components/ModalConfirmacion';
import { initials } from '../utils/format';

const secciones = [
  { to: '/admin', etiqueta: 'Resumen', end: true },
  { to: '/admin/vehiculos', etiqueta: 'Motocicletas' },
  { to: '/admin/catalogos', etiqueta: 'Catálogos' },
  { to: '/admin/componentes', etiqueta: 'Componentes' },
  { to: '/admin/accesorios', etiqueta: 'Accesorios y compatibilidad' }
];

export function AdminLayout() {
  const { usuario, cerrarSesion } = useAuth();
  const editor = useEditor3D();
  const navigate = useNavigate();
  const [confirmar, setConfirmar] = useState(false);
  const [saliendo, setSaliendo] = useState(false);

  const ejecutarCierre = async () => {
    setSaliendo(true);
    await cerrarSesion();
    editor.limpiar();
    setSaliendo(false);
    setConfirmar(false);
    navigate('/');
  };

  return (
    <div className="ms-admin-shell">
      <aside className="ms-admin-sidebar">
        <Link to="/" className="ms-brand ms-brand-compact">
          <img src="/assets/favicon.svg" alt="" width="30" height="30" />
          <span>MotoStudio</span>
        </Link>
        <p className="ms-admin-caption">Panel administrativo</p>
        <nav className="ms-admin-nav" aria-label="Secciones de administración">
          {secciones.map((seccion) => (
            <NavLink
              key={seccion.to}
              to={seccion.to}
              end={seccion.end}
              className={({ isActive }) => `ms-admin-link${isActive ? ' is-active' : ''}`}
            >
              {seccion.etiqueta}
            </NavLink>
          ))}
        </nav>
        <div className="ms-admin-sidebar-footer">
          <div className="ms-user-chip">
            <span className="ms-avatar" aria-hidden="true">
              {initials(usuario?.nombre || 'Admin')}
            </span>
            <span className="ms-user-meta">
              <strong>{usuario?.nombre}</strong>
              <small>{usuario?.rol}</small>
            </span>
          </div>
          <Link to="/" className="ms-btn ms-btn-ghost ms-btn-sm">
            Volver al sitio
          </Link>
          <button
            type="button"
            className="ms-btn ms-btn-secondary ms-btn-sm"
            onClick={() => setConfirmar(true)}
          >
            Cerrar sesión
          </button>
        </div>
      </aside>
      <div className="ms-admin-content">
        <Outlet />
      </div>
      <ModalConfirmacion
        abierto={confirmar}
        titulo="Cerrar sesión"
        mensaje="¿Deseas cerrar la sesión administrativa?"
        textoConfirmar="Cerrar sesión"
        cargando={saliendo}
        variante="danger"
        onConfirmar={ejecutarCierre}
        onCancelar={() => setConfirmar(false)}
      />
    </div>
  );
}
