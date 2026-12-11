import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { AuthShell } from '../modules/usuarios/AuthShell';
import { ErrorMessage } from '../components/ErrorMessage';
import { Spinner } from '../components/Spinner';
import { hasErrors, validateRegisterForm } from '../utils/validate';

const inicial = { nombre: '', correo: '', contrasena: '', confirmacion: '' };

export function RegisterPage() {
  const { registrar } = useAuth();
  const navigate = useNavigate();
  const [formulario, setFormulario] = useState(inicial);
  const [errores, setErrores] = useState({});
  const [errorServidor, setErrorServidor] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const cambiar = (campo) => (event) => {
    setFormulario((previo) => ({ ...previo, [campo]: event.target.value }));
    setErrores((previo) => ({ ...previo, [campo]: undefined }));
  };

  const enviar = async (event) => {
    event.preventDefault();
    const validacion = validateRegisterForm(formulario);
    setErrores(validacion);
    setErrorServidor(null);
    if (hasErrors(validacion)) return;

    setEnviando(true);
    try {
      await registrar({
        nombre: formulario.nombre.trim(),
        correo: formulario.correo.trim(),
        contrasena: formulario.contrasena
      });
      navigate('/mis-disenos', { replace: true });
    } catch (error) {
      setErrorServidor(error.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Nueva cuenta"
      titulo="Crea tu cuenta"
      subtitulo="Registrarte te permite guardar diseños y retomarlos cuando quieras."
      alterno={
        <p style={{ marginTop: 18, fontSize: 13.5, color: 'var(--muted)', textAlign: 'center' }}>
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="ms-link-accent">
            Inicia sesión
          </Link>
        </p>
      }
    >
      <form onSubmit={enviar} noValidate style={{ display: 'grid', gap: 16 }}>
        <div className="ms-field">
          <label className="ms-label" htmlFor="registro-nombre">
            Nombre completo
          </label>
          <input
            id="registro-nombre"
            className="ms-input"
            type="text"
            autoComplete="name"
            placeholder="Tu nombre"
            value={formulario.nombre}
            onChange={cambiar('nombre')}
            aria-invalid={Boolean(errores.nombre)}
          />
          {errores.nombre && <span className="ms-field-error">{errores.nombre}</span>}
        </div>
        <div className="ms-field">
          <label className="ms-label" htmlFor="registro-correo">
            Correo electrónico
          </label>
          <input
            id="registro-correo"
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
        <div className="ms-two-col">
          <div className="ms-field">
            <label className="ms-label" htmlFor="registro-contrasena">
              Contraseña
            </label>
            <input
              id="registro-contrasena"
              className="ms-input"
              type="password"
              autoComplete="new-password"
              placeholder="Mínimo 8 caracteres"
              value={formulario.contrasena}
              onChange={cambiar('contrasena')}
              aria-invalid={Boolean(errores.contrasena)}
            />
            {errores.contrasena && <span className="ms-field-error">{errores.contrasena}</span>}
          </div>
          <div className="ms-field">
            <label className="ms-label" htmlFor="registro-confirmacion">
              Confirmar contraseña
            </label>
            <input
              id="registro-confirmacion"
              className="ms-input"
              type="password"
              autoComplete="new-password"
              placeholder="Repite la contraseña"
              value={formulario.confirmacion}
              onChange={cambiar('confirmacion')}
              aria-invalid={Boolean(errores.confirmacion)}
            />
            {errores.confirmacion && <span className="ms-field-error">{errores.confirmacion}</span>}
          </div>
        </div>

        <p className="ms-hint">
          La contraseña debe tener entre 8 y 72 caracteres, incluir al menos una letra y un número.
        </p>

        {errorServidor && <ErrorMessage mensaje={errorServidor} titulo="No pudimos crear la cuenta" />}

        <button type="submit" className="ms-btn ms-btn-primary" disabled={enviando}>
          {enviando && <Spinner size={16} label="Creando cuenta" />}
          {enviando ? 'Creando cuenta…' : 'Crear cuenta'}
        </button>
      </form>
    </AuthShell>
  );
}
