import { useEffect } from 'react';
import { ErrorMessage } from '../../components/ErrorMessage';
import { Spinner } from '../../components/Spinner';

export function AdminFormModal({
  abierto,
  titulo,
  descripcion,
  children,
  onSubmit,
  onCancelar,
  enviando = false,
  error,
  textoConfirmar = 'Guardar'
}) {
  useEffect(() => {
    if (!abierto) return undefined;
    const manejarTecla = (event) => {
      if (event.key === 'Escape' && !enviando) onCancelar?.();
    };
    document.addEventListener('keydown', manejarTecla);
    return () => document.removeEventListener('keydown', manejarTecla);
  }, [abierto, enviando, onCancelar]);

  if (!abierto) return null;

  return (
    <div
      className="ms-modal-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !enviando) onCancelar?.();
      }}
    >
      <form
        className="ms-modal ms-modal-lg"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit?.(event);
        }}
      >
        <h2 style={{ margin: 0, fontSize: 19 }}>{titulo}</h2>
        {descripcion && (
          <p style={{ margin: '8px 0 0', color: 'var(--muted)', fontSize: 13.5, lineHeight: 1.6 }}>
            {descripcion}
          </p>
        )}
        <div style={{ display: 'grid', gap: 14, marginTop: 18 }}>{children}</div>
        {error && (
          <div style={{ marginTop: 14 }}>
            <ErrorMessage mensaje={error} titulo="No se pudo guardar" />
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 22 }}>
          <button
            type="button"
            className="ms-btn ms-btn-ghost"
            onClick={onCancelar}
            disabled={enviando}
          >
            Cancelar
          </button>
          <button type="submit" className="ms-btn ms-btn-primary" disabled={enviando}>
            {enviando && <Spinner size={16} label="Guardando" />}
            {enviando ? 'Guardando…' : textoConfirmar}
          </button>
        </div>
      </form>
    </div>
  );
}
