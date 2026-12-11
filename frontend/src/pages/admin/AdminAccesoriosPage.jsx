import { useCallback, useEffect, useMemo, useState } from 'react';
import { adminApi } from '../../api/adminApi';
import { AdminFormModal } from '../../modules/administracion/AdminFormModal';
import { ModalConfirmacion } from '../../components/ModalConfirmacion';
import { ErrorMessage } from '../../components/ErrorMessage';
import { Spinner } from '../../components/Spinner';

const formVacio = { nombre: '', tipo: '', descripcion: '', nombreMalla3d: '', activo: true };

export function AdminAccesoriosPage() {
  const [accesorios, setAccesorios] = useState([]);
  const [vehiculos, setVehiculos] = useState([]);
  const [compatibilidades, setCompatibilidades] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);

  const [formulario, setFormulario] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [errorFormulario, setErrorFormulario] = useState(null);
  const [paraDesactivar, setParaDesactivar] = useState(null);
  const [desactivando, setDesactivando] = useState(false);

  const [nuevaCompat, setNuevaCompat] = useState({ vehiculoId: '', accesorioId: '' });
  const [agregandoCompat, setAgregandoCompat] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const [listaAccesorios, listaVehiculos, listaCompat] = await Promise.all([
        adminApi.accesorios.listar(),
        adminApi.vehiculos.listar(),
        adminApi.compatibilidad.listar()
      ]);
      setAccesorios(
        listaAccesorios.data.map((accesorio) => ({
          ...accesorio,
          vehiculoIds: (accesorio.vehiculoIds || []).map(Number)
        }))
      );
      setVehiculos(listaVehiculos.data);
      setCompatibilidades(listaCompat.data);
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
    const temporizador = setTimeout(() => setAviso(null), 5500);
    return () => clearTimeout(temporizador);
  }, [aviso]);

  const nombreVehiculo = (vehiculoId) => {
    const vehiculo = vehiculos.find((item) => item.id === vehiculoId);
    return vehiculo ? `${vehiculo.marcaNombre} ${vehiculo.modelo}` : `Vehículo ${vehiculoId}`;
  };

  const accesoriosDisponibles = useMemo(() => {
    if (!nuevaCompat.vehiculoId) return [];
    const usados = new Set(
      compatibilidades
        .filter((regla) => regla.vehiculoId === Number(nuevaCompat.vehiculoId))
        .map((regla) => regla.accesorioId)
    );
    return accesorios.filter((accesorio) => accesorio.activo && !usados.has(accesorio.id));
  }, [accesorios, compatibilidades, nuevaCompat.vehiculoId]);

  const abrirCrear = () => {
    setErrorFormulario(null);
    setFormulario({ datos: { ...formVacio } });
  };

  const abrirEditar = (accesorio) => {
    setErrorFormulario(null);
    setFormulario({
      id: accesorio.id,
      datos: {
        nombre: accesorio.nombre,
        tipo: accesorio.tipo,
        descripcion: accesorio.descripcion || '',
        nombreMalla3d: accesorio.nombreMalla3d,
        activo: accesorio.activo
      }
    });
  };

  const cambiarCampo = (campo) => (event) => {
    const valor = campo === 'activo' ? event.target.checked : event.target.value;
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
        nombre: formulario.datos.nombre.trim(),
        tipo: formulario.datos.tipo.trim(),
        descripcion: formulario.datos.descripcion.trim(),
        nombreMalla3d: formulario.datos.nombreMalla3d.trim(),
        ...(formulario.id ? { activo: formulario.datos.activo } : {})
      };
      if (formulario.id) await adminApi.accesorios.actualizar(formulario.id, payload);
      else await adminApi.accesorios.crear(payload);
      setAviso(formulario.id ? 'Accesorio actualizado.' : 'Accesorio creado.');
      setFormulario(null);
      await cargar();
    } catch (err) {
      const detalle = err.errors?.length ? ` ${err.errors.join(' ')}` : '';
      setErrorFormulario(`${err.message}${detalle}`);
    } finally {
      setGuardando(false);
    }
  };

  const desactivar = async () => {
    if (!paraDesactivar) return;
    setDesactivando(true);
    try {
      await adminApi.accesorios.eliminar(paraDesactivar.id);
      setAviso('Accesorio desactivado. Sus reglas de compatibilidad se conservan.');
      setParaDesactivar(null);
      await cargar();
    } catch (err) {
      setAviso(err.message);
      setParaDesactivar(null);
    } finally {
      setDesactivando(false);
    }
  };

  const agregarCompat = async (event) => {
    event.preventDefault();
    if (!nuevaCompat.vehiculoId || !nuevaCompat.accesorioId) {
      setAviso('Selecciona una motocicleta y un accesorio activo.');
      return;
    }
    setAgregandoCompat(true);
    try {
      await adminApi.compatibilidad.crear({
        vehiculoId: Number(nuevaCompat.vehiculoId),
        accesorioId: Number(nuevaCompat.accesorioId)
      });
      setAviso('Regla de compatibilidad agregada.');
      setNuevaCompat((previo) => ({ ...previo, accesorioId: '' }));
      await cargar();
    } catch (err) {
      setAviso(err.message);
    } finally {
      setAgregandoCompat(false);
    }
  };

  const quitarCompat = async (regla) => {
    try {
      await adminApi.compatibilidad.eliminar(regla.id);
      setAviso('Regla de compatibilidad eliminada.');
      await cargar();
    } catch (err) {
      setAviso(err.message);
    }
  };

  if (cargando) {
    return (
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '40px 0', color: 'var(--muted)' }}>
        <Spinner size={20} /> Cargando accesorios y compatibilidades…
      </div>
    );
  }

  return (
    <div>
      <header className="ms-admin-header">
        <div>
          <span className="ms-eyebrow">Administración</span>
          <h1>Accesorios y compatibilidad</h1>
          <p>Administra el catálogo de accesorios y qué motocicletas los admiten en el editor.</p>
        </div>
        <button type="button" className="ms-btn ms-btn-primary" onClick={abrirCrear}>
          Nuevo accesorio
        </button>
      </header>

      {aviso && (
        <div className="ms-notice ms-notice-success" role="status">
          {aviso}
        </div>
      )}
      {error && <ErrorMessage mensaje={error} onReintentar={cargar} />}

      <section className="ms-panel ms-panel-pad" style={{ marginBottom: 22 }}>
        <h2 className="ms-panel-title">Accesorios registrados</h2>
        <div className="ms-table-wrap" style={{ marginTop: 12 }}>
          <table className="ms-table">
            <thead>
              <tr>
                <th>Accesorio</th>
                <th>Tipo</th>
                <th>Malla 3D</th>
                <th>Compatible con</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {accesorios.map((accesorio) => (
                <tr key={accesorio.id}>
                  <td>
                    <strong>{accesorio.nombre}</strong>
                    {accesorio.descripcion && <div className="ms-table-sub">{accesorio.descripcion}</div>}
                  </td>
                  <td>{accesorio.tipo}</td>
                  <td className="ms-mono">{accesorio.nombreMalla3d}</td>
                  <td>
                    {accesorio.vehiculoIds.length === 0 ? (
                      <span className="ms-badge ms-badge-warning">sin motos</span>
                    ) : (
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {accesorio.vehiculoIds.map((vehiculoId) => (
                          <span key={vehiculoId} className="ms-badge ms-badge-info">
                            {nombreVehiculo(vehiculoId)}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td>
                    <span
                      className={`ms-badge ${accesorio.activo ? 'ms-badge-success' : 'ms-badge-muted'}`}
                    >
                      {accesorio.activo ? 'activo' : 'inactivo'}
                    </span>
                  </td>
                  <td>
                    <div className="ms-table-actions">
                      <button
                        type="button"
                        className="ms-btn ms-btn-ghost ms-btn-sm"
                        onClick={() => abrirEditar(accesorio)}
                      >
                        Editar
                      </button>
                      {accesorio.activo && (
                        <button
                          type="button"
                          className="ms-btn ms-btn-danger ms-btn-sm"
                          onClick={() => setParaDesactivar(accesorio)}
                        >
                          Desactivar
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="ms-panel ms-panel-pad">
        <h2 className="ms-panel-title">Matriz de compatibilidad</h2>
        <p className="ms-panel-hint">
          Solo las combinaciones registradas aquí aparecen en el editor y son aceptadas por la API
          al guardar un diseño.
        </p>

        <form onSubmit={agregarCompat} className="ms-inline-form">
          <div className="ms-field" style={{ margin: 0, minWidth: 220 }}>
            <label className="ms-label" htmlFor="compat-vehiculo">
              Motocicleta
            </label>
            <select
              id="compat-vehiculo"
              className="ms-select"
              value={nuevaCompat.vehiculoId}
              onChange={(event) =>
                setNuevaCompat({ vehiculoId: event.target.value, accesorioId: '' })
              }
            >
              <option value="">Selecciona…</option>
              {vehiculos.map((vehiculo) => (
                <option key={vehiculo.id} value={vehiculo.id}>
                  {vehiculo.marcaNombre} {vehiculo.modelo} ({vehiculo.estado})
                </option>
              ))}
            </select>
          </div>
          <div className="ms-field" style={{ margin: 0, minWidth: 220 }}>
            <label className="ms-label" htmlFor="compat-accesorio">
              Accesorio
            </label>
            <select
              id="compat-accesorio"
              className="ms-select"
              value={nuevaCompat.accesorioId}
              onChange={(event) =>
                setNuevaCompat((previo) => ({ ...previo, accesorioId: event.target.value }))
              }
              disabled={!nuevaCompat.vehiculoId}
            >
              <option value="">
                {nuevaCompat.vehiculoId ? 'Selecciona…' : 'Elige primero la moto'}
              </option>
              {accesoriosDisponibles.map((accesorio) => (
                <option key={accesorio.id} value={accesorio.id}>
                  {accesorio.nombre} ({accesorio.nombreMalla3d})
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="ms-btn ms-btn-secondary" disabled={agregandoCompat}>
            {agregandoCompat && <Spinner size={15} label="Agregando" />}
            Agregar regla
          </button>
        </form>

        <div className="ms-table-wrap" style={{ marginTop: 18 }}>
          <table className="ms-table">
            <thead>
              <tr>
                <th>Motocicleta</th>
                <th>Accesorio</th>
                <th>Malla</th>
                <th>Estado accesorio</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {compatibilidades.map((regla) => (
                <tr key={regla.id}>
                  <td>{nombreVehiculo(regla.vehiculoId)}</td>
                  <td>{regla.accesorioNombre}</td>
                  <td className="ms-mono">{regla.nombreMalla3d}</td>
                  <td>
                    <span
                      className={`ms-badge ${
                        regla.accesorioActivo ? 'ms-badge-success' : 'ms-badge-muted'
                      }`}
                    >
                      {regla.accesorioActivo ? 'activo' : 'inactivo'}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="ms-btn ms-btn-danger ms-btn-sm"
                      onClick={() => quitarCompat(regla)}
                    >
                      Quitar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <AdminFormModal
        abierto={Boolean(formulario)}
        titulo={formulario?.id ? 'Editar accesorio' : 'Nuevo accesorio'}
        onSubmit={guardar}
        onCancelar={() => setFormulario(null)}
        enviando={guardando}
        error={errorFormulario}
      >
        <div className="ms-two-col">
          <div className="ms-field">
            <label className="ms-label" htmlFor="accesorio-nombre">
              Nombre
            </label>
            <input
              id="accesorio-nombre"
              className="ms-input"
              value={formulario?.datos.nombre || ''}
              onChange={cambiarCampo('nombre')}
            />
          </div>
          <div className="ms-field">
            <label className="ms-label" htmlFor="accesorio-tipo">
              Tipo
            </label>
            <input
              id="accesorio-tipo"
              className="ms-input"
              value={formulario?.datos.tipo || ''}
              onChange={cambiarCampo('tipo')}
              placeholder="Carga, protección, desempeño…"
            />
          </div>
        </div>
        <div className="ms-field">
          <label className="ms-label" htmlFor="accesorio-malla">
            Nombre de malla 3D
          </label>
          <input
            id="accesorio-malla"
            className="ms-input"
            value={formulario?.datos.nombreMalla3d || ''}
            onChange={cambiarCampo('nombreMalla3d')}
            placeholder="alforjas"
          />
        </div>
        <div className="ms-field">
          <label className="ms-label" htmlFor="accesorio-descripcion">
            Descripción
          </label>
          <textarea
            id="accesorio-descripcion"
            className="ms-textarea"
            rows={3}
            maxLength={1000}
            value={formulario?.datos.descripcion || ''}
            onChange={cambiarCampo('descripcion')}
          />
        </div>
        {formulario?.id && (
          <label className="ms-check">
            <input
              type="checkbox"
              checked={Boolean(formulario?.datos.activo)}
              onChange={cambiarCampo('activo')}
            />
            Accesorio activo en el catálogo
          </label>
        )}
      </AdminFormModal>

      <ModalConfirmacion
        abierto={Boolean(paraDesactivar)}
        titulo="Desactivar accesorio"
        mensaje={`"${paraDesactivar?.nombre || ''}" dejará de ofrecerse en el editor. Los diseños que ya lo usan se conservan.`}
        textoConfirmar={desactivando ? 'Desactivando…' : 'Desactivar'}
        cargando={desactivando}
        variante="danger"
        onConfirmar={desactivar}
        onCancelar={() => setParaDesactivar(null)}
      />
    </div>
  );
}
