import { useEffect, useState } from 'react';
import { ModalConfirmacion } from '../../components/ModalConfirmacion';

export function GuardarDisenoModal({
  abierto,
  nombreInicial,
  esActualizacion,
  guardando,
  error,
  onGuardar,
  onCancelar
}) {
  const [nombre, setNombre] = useState(nombreInicial || '');
  const [errorLocal, setErrorLocal] = useState(null);

  useEffect(() => {
    if (abierto) {
      setNombre(nombreInicial || '');
      setErrorLocal(null);
    }
  }, [abierto, nombreInicial]);

  const confirmar = () => {
    const limpio = nombre.trim();
    if (limpio.length < 3) {
      setErrorLocal('El nombre del diseño debe tener al menos 3 caracteres.');
      return;
    }
    if (limpio.length > 80) {
      setErrorLocal('El nombre no puede superar los 80 caracteres.');
      return;
    }
    onGuardar(limpio);
  };

  return (
    <ModalConfirmacion
      abierto={abierto}
      titulo={esActualizacion ? 'Actualizar diseño' : 'Guardar diseño'}
      mensaje={
        esActualizacion
          ? 'Se guardarán los cambios actuales sobre este diseño.'
          : 'Asigna un nombre para encontrar tu diseño fácilmente en Mis Diseños.'
      }
      textoConfirmar={guardando ? 'Guardando…' : esActualizacion ? 'Actualizar' : 'Guardar'}
      cargando={guardando}
      onConfirmar={confirmar}
      onCancelar={onCancelar}
    >
      <div className="ms-field" style={{ marginTop: 16 }}>
        <label className="ms-label" htmlFor="nombre-diseno">
          Nombre del diseño
        </label>
        <input
          id="nombre-diseno"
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
          placeholder="Ej. FZ 250 nocturna"
        />
        {errorLocal && <span className="ms-field-error">{errorLocal}</span>}
        {error && <span className="ms-field-error">{error}</span>}
      </div>
    </ModalConfirmacion>
  );
}
