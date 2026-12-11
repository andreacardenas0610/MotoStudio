import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useEditor3D } from '../context/EditorContext';
import { ModalConfirmacion } from './ModalConfirmacion';
import { initials } from '../utils/format';
import { Spinner } from './Spinner';

const enlacesBase = [
  { to: '/', etiqueta: 'Inicio', end: true },
  { to: '/catalogo', etiqueta: 'Catálogo' },
  { to: '/editor', etiqueta: 'Editor 3D' }
];

export function Navbar() {
  const { usuario, autenticado, esAdmin, cerrarSesion } = useAuth();
  const editor = useEditor3D();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [confirmarSalida, setConfirmarSalida] = useState(false);
  const [saliendo, setSaliendo] = useState(false);

  useEffect(() => {
    setMenuAbierto(false);
  }, [location.pathname]);

  const enlaces = [
    ...enlacesBase,
    ...(autenticado ? [{ to: '/mis-disenos', etiqueta: 'Mis Diseños' }] : []),
    ...(esAdmin ? [{ to: '/admin', etiqueta: 'Administración' }] : [])
  ];

  const ejecutarCierreSesion = async () => {
    setSaliendo(true);
    await cerrarSesion();
    editor.limpiar();
    setSaliendo(false);
    setConfirmarSalida(false);
    // Deja que el guard de cambios pendientes vea el estado limpio antes de navegar.
    setTimeout(() => navigate('/'), 0);
  };

  const solicitarCierreSesion = () => {
    if (editor.hasUnsavedChanges) {
      setConfirmarSalida(true);
      return;
    }
    ejecutarCierreSesion();
  };

  const claseEnlace = ({ isActive }) => `ms-nav-link${isActive ? ' is-active' : ''}`;

  return (
    <header className="ms-navbar">
      <div className="ms-container ms-navbar-inner">
        <Link to="/" className="ms-brand" aria-label="MotoStudio, ir al inicio">
          <img src="/assets/favicon.svg" alt="" width="34" height="34" />
          <span>
            MotoStudio
            <small>Editor 3D de motocicletas</small>
          </span>
        </Link>

        <nav className="ms-nav-links" aria-label="Navegación principal">
          {enlaces.map((enlace) => (
            <NavLink key={enlace.to} to={enlace.to} end={enlace.end} className={claseEnlace}>
              {enlace.etiqueta}
            </NavLink>
          ))}
        </nav>

        <div className="ms-nav-actions">
          {autenticado ? (
            <>
              <div className="ms-user-chip" title={usuario.correo}>
                <span className="ms-avatar" aria-hidden="true">
                  {initials(usuario.nombre)}
                </span>
                <span className="ms-user-meta">
                  <strong>{usuario.nombre}</strong>
                  <small>{usuario.rol}</small>
                </span>
              </div>
              <button
                type="button"
                className="ms-btn ms-btn-ghost ms-btn-sm"
                onClick={solicitarCierreSesion}
                disabled={saliendo}
              >
                {saliendo ? <Spinner size={15} label="Cerrando sesión" /> : 'Cerrar sesión'}
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="ms-btn ms-btn-ghost ms-btn-sm">
                Iniciar sesión
              </Link>
              <Link to="/registro" className="ms-btn ms-btn-primary ms-btn-sm">
                Crear cuenta
              </Link>
            </>
          )}
          <button
            type="button"
            className="ms-mobile-toggle"
            aria-expanded={menuAbierto}
            aria-controls="menu-movil"
            aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setMenuAbierto((valor) => !valor)}
          >
            <span aria-hidden="true">{menuAbierto ? '✕' : '☰'}</span>
          </button>
        </div>
      </div>

      {menuAbierto && (
        <div id="menu-movil" className="ms-mobile-menu">
          {enlaces.map((enlace) => (
            <NavLink key={enlace.to} to={enlace.to} end={enlace.end} className={claseEnlace}>
              {enlace.etiqueta}
            </NavLink>
          ))}
          {!autenticado && (
            <>
              <NavLink to="/login" className={claseEnlace}>
                Iniciar sesión
              </NavLink>
              <NavLink to="/registro" className={claseEnlace}>
                Crear cuenta
              </NavLink>
            </>
          )}
          {autenticado && (
            <button
              type="button"
              className="ms-nav-link"
              style={{ border: 0, background: 'transparent', textAlign: 'left', width: '100%' }}
              onClick={() => {
                setMenuAbierto(false);
                solicitarCierreSesion();
              }}
            >
              Cerrar sesión
            </button>
          )}
        </div>
      )}

      <ModalConfirmacion
        abierto={confirmarSalida}
        titulo="Cambios sin guardar"
        mensaje="Tu diseño actual tiene cambios que aún no guardas. Si cierras sesión se perderán."
        textoConfirmar="Salir y descartar"
        textoCancelar="Seguir editando"
        variante="danger"
        cargando={saliendo}
        onConfirmar={ejecutarCierreSesion}
        onCancelar={() => setConfirmarSalida(false)}
      />
    </header>
  );
}
