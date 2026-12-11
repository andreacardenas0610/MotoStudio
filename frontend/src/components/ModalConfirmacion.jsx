import { useEffect, useRef } from 'react';
import { Spinner } from './Spinner';

export function ModalConfirmacion({
  abierto,
  titulo = 'Confirmar acción',
  mensaje,
  textoConfirmar = 'Confirmar',
  textoCancelar = 'Cancelar',
  variante = 'primary',
  cargando = false,
  onConfirmar,
  onCancelar,
  children
}) {
  const botonRef = useRef(null);

  useEffect(() => {
    if (!abierto) return undefined;
    const manejarTecla = (event) => {
      if (event.key === 'Escape' && !cargando) onCancelar?.();
    };
    document.addEventListener('keydown', manejarTecla);
    botonRef.current?.focus();
    return () => document.removeEventListener('keydown', manejarTecla);
  }, [abierto, cargando, onCancelar]);

  if (!abierto) return null;

  return (
    <div
      className="ms-modal-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !cargando) onCancelar?.();
      }}
    >
      <div className="ms-modal" role="dialog" aria-modal="true" aria-labelledby="modal-titulo">
        <h2 id="modal-titulo" style={{ margin: 0, fontSize: 19, letterSpacing: '-0.01em' }}>
          {titulo}
        </h2>
        {mensaje && (
          <p style={{ margin: '10px 0 0', color: 'var(--muted)', fontSize: 13.5, lineHeight: 1.65 }}>
            {mensaje}
          </p>
        )}
        {children}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
          <button
            type="button"
            className="ms-btn ms-btn-ghost"
            onClick={onCancelar}
            disabled={cargando}
          >
            {textoCancelar}
          </button>
          <button
            ref={botonRef}
            type="button"
            className={`ms-btn ms-btn-${variante}`}
            onClick={onConfirmar}
            disabled={cargando}
          >
            {cargando && <Spinner size={16} label="Procesando" />}
            {textoConfirmar}
          </button>
        </div>
      </div>
    </div>
  );
}
