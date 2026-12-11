import { ModalConfirmacion } from '../../components/ModalConfirmacion';

export function ConfirmDeleteModal({ abierto, diseno, eliminando, error, onConfirmar, onCancelar }) {
  return (
    <ModalConfirmacion
      abierto={abierto}
      titulo="Eliminar diseño"
      mensaje={
        diseno
          ? `Vas a eliminar permanentemente "${diseno.nombreDiseno}". Esta acción no se puede deshacer.`
          : '¿Deseas eliminar este diseño?'
      }
      textoConfirmar={eliminando ? 'Eliminando…' : 'Sí, eliminar'}
      cargando={eliminando}
      variante="danger"
      onConfirmar={onConfirmar}
      onCancelar={onCancelar}
    >
      {error && (
        <p className="ms-field-error" style={{ marginTop: 12 }}>
          {error}
        </p>
      )}
    </ModalConfirmacion>
  );
}
