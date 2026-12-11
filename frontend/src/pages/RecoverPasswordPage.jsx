import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../api/authApi';
import { AuthShell } from '../modules/usuarios/AuthShell';
import { ErrorMessage } from '../components/ErrorMessage';
import { Spinner } from '../components/Spinner';
import { hasErrors, isValidEmail, isValidPassword } from '../utils/validate';

export function RecoverPasswordPage() {
  const [modo, setModo] = useState('solicitar');
  const [correo, setCorreo] = useState('');
  const [token, setToken] = useState('');
  const [nuevaContrasena, setNuevaContrasena] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [mensaje, setMensaje] = useState(null);
  const [error, setError] = useState(null);
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [completado, setCompletado] = useState(false);

  const solicitar = async (event) => {
    event.preventDefault();
    setError(null);
    setMensaje(null);
    if (!isValidEmail(correo)) {
      setErrores({ correo: 'Ingresa un correo electrónico válido.' });
      return;
    }
    setErrores({});
    setEnviando(true);
    try {
      const respuesta = await authApi.recuperar({ correo: correo.trim() });
      setMensaje(respuesta.data.mensaje);
      if (respuesta.data.tokenRecuperacion) {
        setToken(respuesta.data.tokenRecuperacion);
        setModo('restablecer');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  };

  const restablecer = async (event) => {
    event.preventDefault();
    setError(null);
    const validacion = {};
    if (!token.trim()) validacion.token = 'Pega el token de recuperación.';
    if (!isValidPassword(nuevaContrasena)) {
      validacion.nuevaContrasena = 'La contraseña debe tener 8+ caracteres, una letra y un número.';
    }
    if (nuevaContrasena !== confirmacion) validacion.confirmacion = 'Las contraseñas no coinciden.';
    setErrores(validacion);
    if (Object.keys(validacion).length > 0) return;

    setEnviando(true);
    try {
      await authApi.recuperar({
        token: token.trim(),
        nuevaContrasena
      });
      setCompletado(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  };

  if (completado) {
    return (
      <AuthShell eyebrow="Recuperación" titulo="Contraseña actualizada" subtitulo="Ya puedes iniciar sesión con tu nueva contraseña.">
        <div className="ms-empty" style={{ padding: '10px 0' }}>
          <p style={{ color: 'var(--muted)', marginTop: 0 }}>
            Por seguridad, el token de recuperación quedó invalidado.
          </p>
          <Link to="/login" className="ms-btn ms-btn-primary">
            Ir a iniciar sesión
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      eyebrow="Recuperación"
      titulo={modo === 'solicitar' ? 'Recupera tu contraseña' : 'Define una nueva contraseña'}
      subtitulo={
        modo === 'solicitar'
          ? 'Indica el correo de tu cuenta y te daremos un token temporal de recuperación.'
          : 'Usa el token recibido para establecer una contraseña nueva.'
      }
      alterno={
        <p style={{ marginTop: 18, fontSize: 13.5, color: 'var(--muted)', textAlign: 'center' }}>
          <Link to="/login" className="ms-link-accent">
            Volver a iniciar sesión
          </Link>
        </p>
      }
    >
      <div className="ms-tabs" role="tablist" aria-label="Pasos de recuperación">
        <button
          type="button"
          role="tab"
          aria-selected={modo === 'solicitar'}
          className={`ms-tab${modo === 'solicitar' ? ' is-active' : ''}`}
          onClick={() => setModo('solicitar')}
        >
          1. Solicitar token
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={modo === 'restablecer'}
          className={`ms-tab${modo === 'restablecer' ? ' is-active' : ''}`}
          onClick={() => setModo('restablecer')}
        >
          2. Restablecer
        </button>
      </div>

      {mensaje && modo === 'restablecer' && !error && (
        <div className="ms-notice ms-notice-info" role="status">
          {mensaje} En entorno local el token se muestra abajo automáticamente.
        </div>
      )}

      {modo === 'solicitar' ? (
        <form onSubmit={solicitar} noValidate style={{ display: 'grid', gap: 16 }}>
          <div className="ms-field">
            <label className="ms-label" htmlFor="recover-correo">
              Correo electrónico
            </label>
            <input
              id="recover-correo"
              className="ms-input"
              type="email"
              autoComplete="email"
              placeholder="tu@correo.com"
              value={correo}
              onChange={(event) => {
                setCorreo(event.target.value);
                setErrores({});
              }}
              aria-invalid={Boolean(errores.correo)}
            />
            {errores.correo && <span className="ms-field-error">{errores.correo}</span>}
          </div>
          {error && <ErrorMessage mensaje={error} />}
          <button type="submit" className="ms-btn ms-btn-primary" disabled={enviando}>
            {enviando && <Spinner size={16} label="Solicitando token" />}
            {enviando ? 'Solicitando…' : 'Solicitar token'}
          </button>
        </form>
      ) : (
        <form onSubmit={restablecer} noValidate style={{ display: 'grid', gap: 16 }}>
          <div className="ms-field">
            <label className="ms-label" htmlFor="recover-token">
              Token de recuperación
            </label>
            <input
              id="recover-token"
              className="ms-input"
              type="text"
              placeholder="Pega aquí el token"
              value={token}
              onChange={(event) => setToken(event.target.value)}
              aria-invalid={Boolean(errores.token)}
            />
            {errores.token && <span className="ms-field-error">{errores.token}</span>}
          </div>
          <div className="ms-field">
            <label className="ms-label" htmlFor="recover-nueva">
              Nueva contraseña
            </label>
            <input
              id="recover-nueva"
              className="ms-input"
              type="password"
              autoComplete="new-password"
              value={nuevaContrasena}
              onChange={(event) => setNuevaContrasena(event.target.value)}
              aria-invalid={Boolean(errores.nuevaContrasena)}
            />
            {errores.nuevaContrasena && (
              <span className="ms-field-error">{errores.nuevaContrasena}</span>
            )}
          </div>
          <div className="ms-field">
            <label className="ms-label" htmlFor="recover-confirmacion">
              Confirmar contraseña
            </label>
            <input
              id="recover-confirmacion"
              className="ms-input"
              type="password"
              autoComplete="new-password"
              value={confirmacion}
              onChange={(event) => setConfirmacion(event.target.value)}
              aria-invalid={Boolean(errores.confirmacion)}
            />
            {errores.confirmacion && <span className="ms-field-error">{errores.confirmacion}</span>}
          </div>
          {error && <ErrorMessage mensaje={error} />}
          <button type="submit" className="ms-btn ms-btn-primary" disabled={enviando}>
            {enviando && <Spinner size={16} label="Restableciendo contraseña" />}
            {enviando ? 'Actualizando…' : 'Restablecer contraseña'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
