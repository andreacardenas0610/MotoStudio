import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { AuthShell } from '../modules/usuarios/AuthShell';
import { ErrorMessage } from '../components/ErrorMessage';
import { Spinner } from '../components/Spinner';
import { hasErrors, validateLoginForm } from '../utils/validate';

export function LoginPage() {
  const { iniciarSesion, autenticado, esAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [formulario, setFormulario] = useState({ correo: '', contrasena: '' });
  const [errores, setErrores] = useState({});
  const [errorServidor, setErrorServidor] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const destino = location.state?.from || (esAdmin ? '/admin' : '/mis-disenos');

  if (autenticado) {
    return (
      <div className="ms-container" style={{ padding: '60px 0' }}>
        <div className="ms-empty">
          <h1 style={{ fontSize: 22, margin: '0 0 8px' }}>Ya tienes una sesión activa</h1>
          <p style={{ color: 'var(--muted)', margin: '0 0 18px' }}>
            Puedes continuar en tu galería o volver al editor.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/mis-disenos" className="ms-btn ms-btn-primary">
              Ir a Mis Diseños
            </Link>
            <Link to="/editor" className="ms-btn ms-btn-secondary">
              Abrir editor
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const cambiar = (campo) => (event) => {
    setFormulario((previo) => ({ ...previo, [campo]: event.target.value }));
    setErrores((previo) => ({ ...previo, [campo]: undefined }));
  };

  const enviar = async (event) => {
    event.preventDefault();
    const validacion = validateLoginForm(formulario);
    setErrores(validacion);
    setErrorServidor(null);
    if (hasErrors(validacion)) return;

    setEnviando(true);
    try {
      const usuario = await iniciarSesion(formulario.correo.trim(), formulario.contrasena);
      const ruta = location.state?.from || (usuario.rol === 'Admin' ? '/admin' : '/mis-disenos');
      navigate(ruta, { replace: true });
    } catch (error) {
      setErrorServidor(error.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Autenticación"
      titulo="Inicia sesión"
      subtitulo="Accede para guardar tus diseños y administrar tu colección."
      alterno={
        <p style={{ marginTop: 18, fontSize: 13.5, color: 'var(--muted)', textAlign: 'center' }}>
          ¿No tienes cuenta?{' '}
          <Link to="/registro" className="ms-link-accent">
            Regístrate gratis
          </Link>
        </p>
      }
    >
      <form onSubmit={enviar} noValidate style={{ display: 'grid', gap: 16 }}>
        <div className="ms-field">
          <label className="ms-label" htmlFor="login-correo">
            Correo electrónico
          </label>
          <input
            id="login-correo"
            className="ms-input"
            type="email"
            autoComplete="email"
            placeholder="tu@correo.com"
            value={formulario.correo}
            onChange={cambiar('correo')}
            aria-invalid={Boolean(errores.correo)}
          />
          {errores.correo && <span className="ms-field-error">{errores.correo}</span>}
        </div>
        <div className="ms-field">
          <label className="ms-label" htmlFor="login-contrasena">
            Contraseña
          </label>
          <input
            id="login-contrasena"
            className="ms-input"
            type="password"
            autoComplete="current-password"
            placeholder="Tu contraseña"
            value={formulario.contrasena}
            onChange={cambiar('contrasena')}
            aria-invalid={Boolean(errores.contrasena)}
          />
          {errores.contrasena && <span className="ms-field-error">{errores.contrasena}</span>}
        </div>

        {errorServidor && <ErrorMessage mensaje={errorServidor} titulo="No pudimos iniciar sesión" />}

        <button type="submit" className="ms-btn ms-btn-primary" disabled={enviando}>
          {enviando && <Spinner size={16} label="Iniciando sesión" />}
          {enviando ? 'Ingresando…' : 'Iniciar sesión'}
        </button>

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <Link to="/recuperar-contrasena" className="ms-link-muted">
            Olvidé mi contraseña
          </Link>
          <span className="ms-hint" style={{ color: 'var(--muted)' }}>
            Sesión protegida con JWT
          </span>
        </div>

        <div className="ms-demo-box">
          <p>Cuentas del seed para pruebas:</p>
          <code>admin@motostudio.com · Admin123*</code>
          <code>demo@motostudio.com · Demo123*</code>
        </div>
      </form>
    </AuthShell>
  );
}
