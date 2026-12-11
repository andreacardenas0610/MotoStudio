import { useState } from 'react';
import { adminApi } from '../../api/adminApi';
import { AdminFormModal } from './AdminFormModal';
import { formatBytes } from '../../utils/format';

const MAX_BYTES = 25 * 1024 * 1024;

export function GlbUploadForm({ abierto, vehiculo, onCerrar, onSubido }) {
  const [archivo, setArchivo] = useState(null);
  const [error, setError] = useState(null);
  const [subiendo, setSubiendo] = useState(false);

  const cerrar = () => {
    if (subiendo) return;
    setArchivo(null);
    setError(null);
    onCerrar();
  };

  const seleccionar = (event) => {
    const seleccionado = event.target.files?.[0] || null;
    setError(null);
    if (!seleccionado) {
      setArchivo(null);
      return;
    }
    if (!seleccionado.name.toLowerCase().endsWith('.glb')) {
      setArchivo(null);
      setError('El archivo debe tener extensión .glb.');
      return;
    }
    if (seleccionado.size > MAX_BYTES) {
      setArchivo(null);
      setError(`El archivo supera el límite de ${formatBytes(MAX_BYTES)}.`);
      return;
    }
    if (seleccionado.size < 20) {
      setArchivo(null);
      setError('El archivo es demasiado pequeño para ser un GLB válido.');
      return;
    }
    setArchivo(seleccionado);
  };

  const subir = async () => {
    if (!archivo) {
      setError('Selecciona un archivo .glb antes de continuar.');
      return;
    }
    setSubiendo(true);
    setError(null);
    try {
      const respuesta = await adminApi.modelos3d.subir(vehiculo.id, archivo);
      onSubido(respuesta.data);
      setArchivo(null);
      onCerrar();
    } catch (err) {
      const detalle = err.errors?.length ? ` ${err.errors.join(' ')}` : '';
      setError(`${err.message}${detalle}`);
    } finally {
      setSubiendo(false);
    }
  };

  return (
    <AdminFormModal
      abierto={abierto}
      titulo={`Subir modelo 3D · ${vehiculo?.marcaNombre || ''} ${vehiculo?.modelo || ''}`}
      descripcion="El backend valida extensión, tamaño máximo y cabecera binaria glTF antes de guardar el archivo en backend/storage/models."
      onSubmit={subir}
      onCancelar={cerrar}
      enviando={subiendo}
      error={error}
      textoConfirmar="Validar y guardar"
    >
      <div className="ms-field">
        <label className="ms-label" htmlFor="archivo-glb">
          Archivo .glb
        </label>
        <input
          id="archivo-glb"
          className="ms-input"
          type="file"
          accept=".glb,model/gltf-binary"
          onChange={seleccionar}
        />
        <span className="ms-hint">
          Máximo {formatBytes(MAX_BYTES)}. Las mallas internas deben llamarse igual que los
          componentes (ej. tanque, carenado, llanta_delantera).
        </span>
      </div>

      {archivo && (
        <div className="ms-notice ms-notice-info">
          {archivo.name} · {formatBytes(archivo.size)}
        </div>
      )}

      {vehiculo?.modelo3dUrl && (
        <p className="ms-panel-hint">
          Modelo actual: {vehiculo.rutaArchivo} ({formatBytes(vehiculo.tamanoBytes)}). Al subir uno
          nuevo se reemplazará automáticamente.
        </p>
      )}
    </AdminFormModal>
  );
}
