import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/authApi';
import { getToken, setToken } from '../api/client';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(() => Boolean(getToken()));

  useEffect(() => {
    let activo = true;
    if (!getToken()) {
      setCargando(false);
      return undefined;
    }
    authApi
      .perfil()
      .then((respuesta) => {
        if (activo) setUsuario(respuesta.data);
      })
      .catch(() => {
        setToken(null);
        if (activo) setUsuario(null);
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    const manejarSesionExpirada = () => setUsuario(null);
    window.addEventListener('motostudio:unauthorized', manejarSesionExpirada);
    return () => window.removeEventListener('motostudio:unauthorized', manejarSesionExpirada);
  }, []);

  const iniciarSesion = useCallback(async (correo, contrasena) => {
    const respuesta = await authApi.login({ correo, contrasena });
    setToken(respuesta.data.token);
    setUsuario(respuesta.data.usuario);
    return respuesta.data.usuario;
  }, []);

  const registrar = useCallback(async (payload) => {
    const respuesta = await authApi.registro(payload);
    setToken(respuesta.data.token);
    setUsuario(respuesta.data.usuario);
    return respuesta.data.usuario;
  }, []);

  const cerrarSesion = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      /* el token se descarta localmente aunque el servidor no responda */
    }
    setToken(null);
    setUsuario(null);
  }, []);

  const valor = useMemo(
    () => ({
      usuario,
      cargando,
      autenticado: Boolean(usuario),
      esAdmin: usuario?.rol === 'Admin',
      iniciarSesion,
      registrar,
      cerrarSesion
    }),
    [usuario, cargando, iniciarSesion, registrar, cerrarSesion]
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}
