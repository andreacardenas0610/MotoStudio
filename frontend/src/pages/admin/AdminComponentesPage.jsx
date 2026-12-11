import { useCallback, useEffect, useMemo, useState } from 'react';
import { adminApi } from '../../api/adminApi';
import { AdminFormModal } from '../../modules/administracion/AdminFormModal';
import { ModalConfirmacion } from '../../components/ModalConfirmacion';
import { ErrorMessage } from '../../components/ErrorMessage';
import { Spinner } from '../../components/Spinner';

const formVacio = {
  vehiculoId: '',
  nombreMalla: '',
  etiquetaVisible: '',
  editable: true,
  colorBaseHex: '#D7263D',
  acabadoBaseId: ''
};

export function AdminComponentesPage() {
  const [componentes, setComponentes] = useState([]);
  const [vehiculos, setVehiculos] = useState([]);
  const [acabados, setAcabados] = useState([]);
  const [filtroVehiculo, setFiltroVehiculo] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);

  const [formulario, setFormulario] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [errorFormulario, setErrorFormulario] = useState(null);
  const [paraEliminar, setParaEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const [listaComponentes, listaVehiculos, catalogos] = await Promise.all([
        adminApi.componentes.listar(),
        adminApi.vehiculos.listar(),
        adminApi.catalogos()
      ]);
      setComponentes(listaComponentes.data);
      setVehiculos(listaVehiculos.data);
      setAcabados(catalogos.data.acabados);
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
    const temporizador = setTimeout(() => setAviso(null), 5000);
    return () => clearTimeout(temporizador);
  }, [aviso]);

  const nombreVehiculo = (vehiculoId) => {
    const vehiculo = vehiculos.find((item) => item.id === vehiculoId);
    return vehiculo ? `${vehiculo.marcaNombre} ${vehiculo.modelo}` : `Vehículo ${vehiculoId}`;
  };

  const visibles = useMemo(
    () =>
      filtroVehiculo
        ? componentes.filter((componente) => componente.vehiculoId === Number(filtroVehiculo))
        : componentes,
    [componentes, filtroVehiculo]
  );

  const abrirCrear = () => {
    setErrorFormulario(null);
    setFormulario({
      datos: {
        ...formVacio,
        vehiculoId: filtroVehiculo || vehiculos[0]?.id || '',
        acabadoBaseId: acabados[0]?.id || ''
      }
    });
  };

  const abrirEditar = (componente) => {
    setErrorFormulario(null);
    setFormulario({
      id: componente.id,
      datos: {
        vehiculoId: componente.vehiculoId,
        nombreMalla: componente.nombreMalla,
        etiquetaVisible: componente.etiquetaVisible,
        editable: componente.editable,
        colorBaseHex: componente.colorBaseHex,
        acabadoBaseId: componente.acabadoBaseId
      }
    });
  };

  const cambiarCampo = (campo) => (event) => {
    const valor =
      campo === 'editable' ? event.target.checked : event.target.value;
    setFormulario((previo) => ({
      ...previo,
      datos: { ...previo.datos, [campo]: valor }
    }));
  };

  const guardar = async () => {
    if (!formulario) return;
    setGuardando(true);
    setErrorFormulario(null);
    try {
      const payload = {
        vehiculoId: Number(formulario.datos.vehiculoId),
        nombreMalla: formulario.datos.nombreMalla.trim(),
        etiquetaVisible: formulario.datos.etiquetaVisible.trim(),
        editable: formulario.datos.editable,
        colorBaseHex: formulario.datos.colorBaseHex.trim(),
        acabadoBaseId: Number(formulario.datos.acabadoBaseId)
      };
      if (formulario.id) await adminApi.componentes.actualizar(formulario.id, payload);
      else await adminApi.componentes.crear(payload);
      setAviso(formulario.id ? 'Componente actualizado.' : 'Componente creado.');
      setFormulario(null);
      await cargar();
    } catch (err) {
      const detalle = err.errors?.length ? ` ${err.errors.join(' ')}` : '';
      setErrorFormulario(`${err.message}${detalle}`);
    } finally {
      setGuardando(false);
    }
  };

  const eliminar = async () => {
    if (!paraEliminar) return;
    setEliminando(true);
    try {
      await adminApi.componentes.eliminar(paraEliminar.id);
      setAviso('Componente eliminado.');
      setParaEliminar(null);
      await cargar();
    } catch (err) {
      setAviso(err.message);
      setParaEliminar(null);
    } finally {
      setEliminando(false);
    }
  };

  if (cargando) {
    return (
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '40px 0', color: 'var(--muted)' }}>
        <Spinner size={20} /> Cargando componentes…
      </div>
    );
  }

  return (
    <div>
      <header className="ms-admin-header">
        <div>
          <span className="ms-eyebrow">Administración</span>
          <h1>Componentes por vehículo</h1>
          <p>Define qué mallas del modelo 3D son editables y su apariencia base de fábrica.</p>
        </div>
        <button type="button" className="ms-btn ms-btn-primary" onClick={abrirCrear}>
          Nuevo componente
        </button>
      </header>

      {aviso && (
        <div className="ms-notice ms-notice-success" role="status">
          {aviso}
        </div>
      )}
      {error && <ErrorMessage mensaje={error} onReintentar={cargar} />}

      <div className="ms-admin-toolbar">
        <div className="ms-field" style={{ margin: 0, minWidth: 260 }}>
          <label className="ms-label" htmlFor="filtro-vehiculo-componentes">
            Filtrar por motocicleta
          </label>
          <select
            id="filtro-vehiculo-componentes"
            className="ms-select"
            value={filtroVehiculo}
            onChange={(event) => setFiltroVehiculo(event.target.value)}
          >
            <option value="">Todas las motocicletas</option>
            {vehiculos.map((vehiculo) => (
              <option key={vehiculo.id} value={vehiculo.id}>
                {vehiculo.marcaNombre} {vehiculo.modelo} ({vehiculo.estado})
              </option>
            ))}
          </select>
        </div>
        <span className="ms-badge ms-badge-muted">{visibles.length} componentes</span>
      </div>

      <div className="ms-table-wrap">
        <table className="ms-table">
          <thead>
            <tr>
              <th>Motocicleta</th>
              <th>Etiqueta</th>
              <th>Malla</th>
              <th>Editable</th>
              <th>Color base</th>
              <th>Acabado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {visibles.map((componente) => (
              <tr key={componente.id}>
                <td>{nombreVehiculo(componente.vehiculoId)}</td>
                <td>
                  <strong>{componente.etiquetaVisible}</strong>
                </td>
                <td className="ms-mono">{componente.nombreMalla}</td>
                <td>
                  <span
                    className={`ms-badge ${
                      componente.editable ? 'ms-badge-success' : 'ms-badge-warning'
                    }`}
                  >
                    {componente.editable ? 'editable' : 'bloqueada'}
                  </span>
                </td>
                <td>
                  <span className="ms-swatch-dot" style={{ background: componente.colorBaseHex }} />
                  <span className="ms-mono" style={{ marginLeft: 8 }}>
                    {componente.colorBaseHex}
                  </span>
                </td>
                <td>{componente.acabadoBaseNombre}</td>
                <td>
                  <div className="ms-table-actions">
                    <button
                      type="button"
                      className="ms-btn ms-btn-ghost ms-btn-sm"
                      onClick={() => abrirEditar(componente)}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      className="ms-btn ms-btn-danger ms-btn-sm"
                      onClick={() => setParaEliminar(componente)}
                    >
                      Eliminar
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
        titulo={formulario?.id ? 'Editar componente' : 'Nuevo componente'}
        onSubmit={guardar}
        onCancelar={() => setFormulario(null)}
        enviando={guardando}
        error={errorFormulario}
      >
        <div className="ms-field">
          <label className="ms-label" htmlFor="componente-vehiculo">
            Motocicleta
          </label>
          <select
            id="componente-vehiculo"
            className="ms-select"
            value={formulario?.datos.vehiculoId || ''}
            onChange={cambiarCampo('vehiculoId')}
            disabled={Boolean(formulario?.id)}
          >
            <option value="">Selecciona…</option>
            {vehiculos.map((vehiculo) => (
              <option key={vehiculo.id} value={vehiculo.id}>
                {vehiculo.marcaNombre} {vehiculo.modelo}
              </option>
            ))}
          </select>
        </div>
        <div className="ms-two-col">
          <div className="ms-field">
            <label className="ms-label" htmlFor="componente-malla">
              Nombre de malla (GLB)
            </label>
            <input
              id="componente-malla"
              className="ms-input"
              value={formulario?.datos.nombreMalla || ''}
              onChange={cambiarCampo('nombreMalla')}
              placeholder="tanque"
            />
          </div>
          <div className="ms-field">
            <label className="ms-label" htmlFor="componente-etiqueta">
              Etiqueta visible
            </label>
            <input
              id="componente-etiqueta"
              className="ms-input"
              value={formulario?.datos.etiquetaVisible || ''}
              onChange={cambiarCampo('etiquetaVisible')}
              placeholder="Tanque"
            />
          </div>
        </div>
        <div className="ms-two-col">
          <div className="ms-field">
            <label className="ms-label" htmlFor="componente-color">
              Color base
            </label>
            <div style={{ display: 'flex', gap: 10 }}>
              <input
                type="color"
                aria-label="Color base"
                value={
                  /^#[0-9A-Fa-f]{6}$/.test(formulario?.datos.colorBaseHex || '')
                    ? formulario.datos.colorBaseHex
                    : '#d7263d'
                }
                onChange={cambiarCampo('colorBaseHex')}
                style={{ width: 52, height: 42, background: 'transparent', border: 'none' }}
              />
              <input
                id="componente-color"
                className="ms-input"
                value={formulario?.datos.colorBaseHex || ''}
                onChange={cambiarCampo('colorBaseHex')}
              />
            </div>
          </div>
          <div className="ms-field">
            <label className="ms-label" htmlFor="componente-acabado">
              Acabado base
            </label>
            <select
              id="componente-acabado"
              className="ms-select"
              value={formulario?.datos.acabadoBaseId || ''}
              onChange={cambiarCampo('acabadoBaseId')}
            >
              <option value="">Selecciona…</option>
              {acabados.map((acabado) => (
                <option key={acabado.id} value={acabado.id}>
                  {acabado.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>
        <label className="ms-check">
          <input
            type="checkbox"
            checked={Boolean(formulario?.datos.editable)}
            onChange={cambiarCampo('editable')}
          />
          Permitir personalización de esta pieza en el editor
        </label>
      </AdminFormModal>

      <ModalConfirmacion
        abierto={Boolean(paraEliminar)}
        titulo="Eliminar componente"
        mensaje={`Se eliminará "${paraEliminar?.etiquetaVisible || ''}" (${paraEliminar?.nombreMalla || ''}). Si aparece en diseños guardados, el servidor rechazará la operación.`}
        textoConfirmar={eliminando ? 'Eliminando…' : 'Eliminar'}
        cargando={eliminando}
        variante="danger"
        onConfirmar={eliminar}
        onCancelar={() => setParaEliminar(null)}
      />
    </div>
  );
}
