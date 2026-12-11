import { useEffect } from 'react';
import { useBlocker } from 'react-router-dom';

const MENSAJE = 'Tienes cambios sin guardar en tu diseño. ¿Deseas descartarlos?';

export function useUnsavedChangesWarning(activo, mensaje = MENSAJE) {
  const blocker = useBlocker(activo);

  useEffect(() => {
    if (!activo) return undefined;
    const manejarBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = mensaje;
      return mensaje;
    };
    window.addEventListener('beforeunload', manejarBeforeUnload);
    return () => window.removeEventListener('beforeunload', manejarBeforeUnload);
  }, [activo, mensaje]);

  return blocker;
}
