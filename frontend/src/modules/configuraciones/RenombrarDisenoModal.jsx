import { useEffect, useState } from 'react';
import { ModalConfirmacion } from '../../components/ModalConfirmacion';

export function RenombrarDisenoModal({ abierto, nombreActual, guardando, error, onRenombrar, onCancelar }) {
  const [nombre, setNombre] = useState(nombreActual || '');
  const [errorLocal, setErrorLocal] = useState(null);

  useEffect(() => {
    if (abierto) {
      setNombre(nombreActual || '');
      setErrorLocal(null);
    }
  }, [abierto, nombreActual]);

  const confirmar = () => {
    const limpio = nombre.trim();
    if (limpio.length < 3) {
      setErrorLocal('Usa al menos 3 caracteres.');
      return;
    }
    onRenombrar(limpio);
  };

  return (
    <ModalConfirmacion
      abierto={abierto}
      titulo="Renombrar diseño"
      textoConfirmar={guardando ? 'Guardando…' : 'Renombrar'}
      cargando={guardando}
      onConfirmar={confirmar}
      onCancelar={onCancelar}
    >
      <div className="ms-field" style={{ marginTop: 16 }}>
        <label className="ms-label" htmlFor="nuevo-nombre">
          Nuevo nombre
        </label>
        <input
          id="nuevo-nombre"
          className="ms-input"
          type="text"
          maxLength={80}
          value={nombre}
          autoFocus
          onChange={(event) => {
            setNombre(event.target.value);
            setErrorLocal(null);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              confirmar();
            }
          }}
        />
        {errorLocal && <span className="ms-field-error">{errorLocal}</span>}
        {error && <span className="ms-field-error">{error}</span>}
      </div>
    </ModalConfirmacion>
  );
}
