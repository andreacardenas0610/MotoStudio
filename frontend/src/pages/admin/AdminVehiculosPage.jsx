import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../../api/adminApi';
import { AdminFormModal } from '../../modules/administracion/AdminFormModal';
import { GlbUploadForm } from '../../modules/administracion/GlbUploadForm';
import { ModalConfirmacion } from '../../components/ModalConfirmacion';
import { ErrorMessage } from '../../components/ErrorMessage';
import { Spinner } from '../../components/Spinner';
import { formatBytes } from '../../utils/format';

const formVacio = {
  marcaId: '',
  categoriaId: '',
  modelo: '',
  anio: new Date().getFullYear(),
  descripcion: '',
  imagenPortada: ''
};

export function AdminVehiculosPage() {
  const [vehiculos, setVehiculos] = useState([]);
  const [catalogos, setCatalogos] = useState({ marcas: [], categorias: [] });
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);

  const [formulario, setFormulario] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [errorFormulario, setErrorFormulario] = useState(null);
  const [paraEstado, setParaEstado] = useState(null);
  const [cambiandoEstado, setCambiandoEstado] = useState(false);
  const [paraSubir, setParaSubir] = useState(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const [listaVehiculos, listaCatalogos] = await Promise.all([
        adminApi.vehiculos.listar(),
        adminApi.catalogos()
      ]);
      setVehiculos(listaVehiculos.data);
      setCatalogos({
        marcas: listaCatalogos.data.marcas,
        categorias: listaCatalogos.data.categorias
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  useEffect(() => {
    if (!aviso) return undefined;
    const temporizador = setTimeout(() => setAviso(null), 6000);
    return () => clearTimeout(temporizador);
  }, [aviso]);

  const abrirCrear = () => {
    setErrorFormulario(null);
    setFormulario({
      modo: 'crear',
      datos: {
        ...formVacio,
        marcaId: catalogos.marcas.find((marca) => marca.activo)?.id || '',
        categoriaId: catalogos.categorias.find((categoria) => categoria.activo)?.id || ''
      }
    });
  };

  const abrirEditar = (vehiculo) => {
    setErrorFormulario(null);
    setFormulario({
      modo: 'editar',
      id: vehiculo.id,
      datos: {
        marcaId: vehiculo.marcaId,
        categoriaId: vehiculo.categoriaId,
        modelo: vehiculo.modelo,
        anio: vehiculo.anio,
        descripcion: vehiculo.descripcion || '',
        imagenPortada: vehiculo.imagenPortada || ''
      }
    });
  };

  const cambiarCampo = (campo) => (event) => {
    setFormulario((previo) => ({
      ...previo,
      datos: { ...previo.datos, [campo]: event.target.value }
    }));
  };

  const guardar = async () => {
    if (!formulario) return;
    setGuardando(true);
    setErrorFormulario(null);
    try {
      const payload = {
        marcaId: Number(formulario.datos.marcaId),
        categoriaId: Number(formulario.datos.categoriaId),
        modelo: formulario.datos.modelo.trim(),
        anio: Number(formulario.datos.anio),
        descripcion: formulario.datos.descripcion.trim(),
        imagenPortada: formulario.datos.imagenPortada.trim() || null
      };
      if (formulario.modo === 'crear') {
        await adminApi.vehiculos.crear(payload);
        setAviso('Motocicleta creada. Recuerda subir su modelo .glb y sus componentes.');
      } else {
        await adminApi.vehiculos.actualizar(formulario.id, payload);
        setAviso('Motocicleta actualizada.');
      }
      setFormulario(null);
      await cargar();
    } catch (err) {
      const detalle = err.errors?.length ? ` ${err.errors.join(' ')}` : '';
      setErrorFormulario(`${err.message}${detalle}`);
    } finally {
      setGuardando(false);
    }
  };

  const solicitarEstado = (vehiculo) => {
    if (vehiculo.estado === 'inactivo') {
      ejecutarEstado(vehiculo, 'activo');
      return;
    }
    setParaEstado(vehiculo);
  };

  const ejecutarEstado = async (vehiculo, estado) => {
    setCambiandoEstado(true);
    try {
      await adminApi.vehiculos.cambiarEstado(vehiculo.id, estado);
      setAviso(
        estado === 'activo'
          ? 'Motocicleta activada y visible en el catálogo.'
          : 'Motocicleta desactivada. Sus diseños históricos permanecen intactos.'
      );
      setParaEstado(null);
      await cargar();
    } catch (err) {
      setAviso(err.message);
    } finally {
      setCambiandoEstado(false);
    }
  };

  if (cargando) {
    return (
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', color: 'var(--muted)', padding: '40px 0' }}>
        <Spinner size={20} /> Cargando inventario…
      </div>
    );
  }

  return (
    <div>
      <header className="ms-admin-header">
        <div>
          <span className="ms-eyebrow">Administración</span>
          <h1>Motocicletas</h1>
          <p>Gestiona el inventario, la visibilidad pública y los modelos 3D validados.</p>
        </div>
        <button type="button" className="ms-btn ms-btn-primary" onClick={abrirCrear}>
          Nueva motocicleta
        </button>
      </header>

      {aviso && (
        <div className="ms-notice ms-notice-success" role="status">
          {aviso}
        </div>
      )}
      {error && <ErrorMessage mensaje={error} onReintentar={cargar} />}

      <div className="ms-table-wrap">
        <table className="ms-table">
          <thead>
            <tr>
              <th>Motocicleta</th>
              <th>Marca / Categoría</th>
              <th>Año</th>
              <th>Estado</th>
              <th>Piezas</th>
              <th>Diseños</th>
              <th>Modelo 3D</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {vehiculos.map((vehiculo) => (
              <tr key={vehiculo.id}>
                <td>
                  <strong>{vehiculo.modelo}</strong>
                  <div className="ms-table-sub">ID {vehiculo.id}</div>
                </td>
                <td>
                  {vehiculo.marcaNombre}
                  <div className="ms-table-sub">{vehiculo.categoriaNombre}</div>
                </td>
                <td>{vehiculo.anio}</td>
                <td>
                  <span
                    className={`ms-badge ${
                      vehiculo.estado === 'activo' ? 'ms-badge-success' : 'ms-badge-muted'
                    }`}
                  >
                    {vehiculo.estado}
                  </span>
                </td>
                <td>{vehiculo.totalComponentes}</td>
                <td>{vehiculo.totalDisenos}</td>
                <td>
                  {vehiculo.modelo3dUrl ? (
                    <>
                      <span className="ms-badge ms-badge-info">GLB</span>
                      <div className="ms-table-sub">{formatBytes(vehiculo.tamanoBytes)}</div>
                    </>
                  ) : (
                    <span className="ms-badge ms-badge-warning">Sin modelo</span>
                  )}
                </td>
                <td>
                  <div className="ms-table-actions">
                    <button
                      type="button"
                      className="ms-btn ms-btn-ghost ms-btn-sm"
                      onClick={() => abrirEditar(vehiculo)}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      className="ms-btn ms-btn-ghost ms-btn-sm"
                      onClick={() => setParaSubir(vehiculo)}
                    >
                      Subir .glb
                    </button>
                    <button
                      type="button"
                      className={`ms-btn ms-btn-sm ${
                        vehiculo.estado === 'activo' ? 'ms-btn-danger' : 'ms-btn-secondary'
                      }`}
                      onClick={() => solicitarEstado(vehiculo)}
                    >
                      {vehiculo.estado === 'activo' ? 'Desactivar' : 'Activar'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <AdminFormModal
        abierto={Boolean(formulario)}
        titulo={formulario?.modo === 'crear' ? 'Nueva motocicleta' : 'Editar motocicleta'}
        onSubmit={guardar}
        onCancelar={() => setFormulario(null)}
        enviando={guardando}
        error={errorFormulario}
      >
        <div className="ms-two-col">
          <div className="ms-field">
            <label className="ms-label" htmlFor="vehiculo-marca">
              Marca
            </label>
            <select
              id="vehiculo-marca"
              className="ms-select"
              value={formulario?.datos.marcaId || ''}
              onChange={cambiarCampo('marcaId')}
            >
              <option value="">Selecciona…</option>
              {catalogos.marcas.map((marca) => (
                <option key={marca.id} value={marca.id}>
                  {marca.nombre} {marca.activo ? '' : '(inactiva)'}
                </option>
              ))}
            </select>
          </div>
          <div className="ms-field">
            <label className="ms-label" htmlFor="vehiculo-categoria">
              Categoría
            </label>
            <select
              id="vehiculo-categoria"
              className="ms-select"
              value={formulario?.datos.categoriaId || ''}
              onChange={cambiarCampo('categoriaId')}
            >
              <option value="">Selecciona…</option>
              {catalogos.categorias.map((categoria) => (
                <option key={categoria.id} value={categoria.id}>
                  {categoria.nombre} {categoria.activo ? '' : '(inactiva)'}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="ms-two-col">
          <div className="ms-field">
            <label className="ms-label" htmlFor="vehiculo-modelo">
              Modelo
            </label>
            <input
              id="vehiculo-modelo"
              className="ms-input"
              value={formulario?.datos.modelo || ''}
              onChange={cambiarCampo('modelo')}
              placeholder="Ej. FZ 250"
            />
          </div>
          <div className="ms-field">
            <label className="ms-label" htmlFor="vehiculo-anio">
              Año
            </label>
            <input
              id="vehiculo-anio"
              className="ms-input"
              type="number"
              min="1900"
              max="2100"
              value={formulario?.datos.anio ?? ''}
              onChange={cambiarCampo('anio')}
            />
          </div>
        </div>
        <div className="ms-field">
          <label className="ms-label" htmlFor="vehiculo-descripcion">
            Descripción
          </label>
          <textarea
            id="vehiculo-descripcion"
            className="ms-textarea"
            rows={3}
            maxLength={2000}
            value={formulario?.datos.descripcion || ''}
            onChange={cambiarCampo('descripcion')}
            placeholder="Resumen del modelo para el catálogo"
          />
        </div>
        <div className="ms-field">
          <label className="ms-label" htmlFor="vehiculo-imagen">
            Ruta de imagen de portada
          </label>
          <input
            id="vehiculo-imagen"
            className="ms-input"
            value={formulario?.datos.imagenPortada || ''}
            onChange={cambiarCampo('imagenPortada')}
            placeholder="/assets/motos/fz250.svg"
          />
          <span className="ms-hint">Ruta pública (frontend/public) o URL absoluta.</span>
        </div>
      </AdminFormModal>

      <ModalConfirmacion
        abierto={Boolean(paraEstado)}
        titulo="Desactivar motocicleta"
        mensaje={`"${paraEstado?.modelo || ''}" dejará de aparecer en el catálogo público, pero sus diseños históricos y componentes se conservan.`}
        textoConfirmar={cambiandoEstado ? 'Desactivando…' : 'Desactivar'}
        cargando={cambiandoEstado}
        variante="danger"
        onConfirmar={() => paraEstado && ejecutarEstado(paraEstado, 'inactivo')}
        onCancelar={() => setParaEstado(null)}
      />

      {paraSubir && (
        <GlbUploadForm
          abierto
          vehiculo={paraSubir}
          onCerrar={() => setParaSubir(null)}
          onSubido={(data) => {
            setAviso(
              `Modelo 3D validado: ${data.validacion?.meshCount} mallas, ${data.validacion?.nodeCount} nodos, ${formatBytes(
                data.tamanoBytes
              )}.`
            );
            cargar();
          }}
        />
      )}
    </div>
  );
}
