import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../../api/adminApi';
import { AdminFormModal } from '../../modules/administracion/AdminFormModal';
import { ModalConfirmacion } from '../../components/ModalConfirmacion';
import { ErrorMessage } from '../../components/ErrorMessage';
import { Spinner } from '../../components/Spinner';

const TABS = [
  { clave: 'marcas', etiqueta: 'Marcas' },
  { clave: 'categorias', etiqueta: 'Categorías' },
  { clave: 'colores', etiqueta: 'Colores' },
  { clave: 'acabados', etiqueta: 'Acabados PBR' }
];

const estadoInicial = { marcas: [], categorias: [], colores: [], acabados: [] };

export function AdminCatalogosPage() {
  const [catalogos, setCatalogos] = useState(estadoInicial);
  const [tab, setTab] = useState('marcas');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);

  const [formulario, setFormulario] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [errorFormulario, setErrorFormulario] = useState(null);
  const [paraEliminarAcabado, setParaEliminarAcabado] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const respuesta = await adminApi.catalogos();
      setCatalogos(respuesta.data);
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

  const abrirCrear = () => {
    setErrorFormulario(null);
    if (tab === 'acabados') {
      setFormulario({
        tipo: tab,
        datos: { nombre: '', roughness: 0.5, metalness: 0.2, clearcoat: 0 }
      });
      return;
    }
    setFormulario({ tipo: tab, datos: tab === 'colores' ? { nombre: '', codigoHex: '#FF6B1A' } : { nombre: '' } });
  };

  const abrirEditar = (item) => {
    setErrorFormulario(null);
    if (tab === 'acabados') {
      setFormulario({
        tipo: tab,
        id: item.id,
        datos: {
          nombre: item.nombre,
          roughness: item.roughness,
          metalness: item.metalness,
          clearcoat: item.clearcoat
        }
      });
      return;
    }
    setFormulario({
      tipo: tab,
      id: item.id,
      datos:
        tab === 'colores'
          ? { nombre: item.nombre, codigoHex: item.codigoHex }
          : { nombre: item.nombre }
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
      const { tipo, id, datos } = formulario;
      let payload;
      if (tipo === 'colores') {
        payload = { nombre: datos.nombre.trim(), codigoHex: datos.codigoHex.trim() };
      } else if (tipo === 'acabados') {
        payload = {
          nombre: datos.nombre.trim(),
          roughness: Number(datos.roughness),
          metalness: Number(datos.metalness),
          clearcoat: Number(datos.clearcoat)
        };
      } else {
        payload = { nombre: datos.nombre.trim() };
      }

      if (id) await adminApi[tipo].actualizar(id, payload);
      else await adminApi[tipo].crear(payload);

      setAviso(id ? 'Registro actualizado.' : 'Registro creado.');
      setFormulario(null);
      await cargar();
    } catch (err) {
      const detalle = err.errors?.length ? ` ${err.errors.join(' ')}` : '';
      setErrorFormulario(`${err.message}${detalle}`);
    } finally {
      setGuardando(false);
    }
  };

  const alternarActivo = async (item) => {
    try {
      await adminApi[tab].actualizar(item.id, { activo: !item.activo });
      setAviso(item.activo ? 'Registro desactivado.' : 'Registro activado.');
      await cargar();
    } catch (err) {
      setAviso(err.message);
    }
  };

  const eliminarAcabado = async () => {
    if (!paraEliminarAcabado) return;
    setEliminando(true);
    try {
      await adminApi.acabados.eliminar(paraEliminarAcabado.id);
      setAviso('Acabado eliminado.');
      setParaEliminarAcabado(null);
      await cargar();
    } catch (err) {
      setAviso(err.message);
      setParaEliminarAcabado(null);
    } finally {
      setEliminando(false);
    }
  };

  const items = catalogos[tab] || [];

  return (
    <div>
      <header className="ms-admin-header">
        <div>
          <span className="ms-eyebrow">Administración</span>
          <h1>Catálogos maestros</h1>
          <p>Marcas, categorías, paleta oficial de colores y acabados PBR disponibles.</p>
        </div>
        <button type="button" className="ms-btn ms-btn-primary" onClick={abrirCrear}>
          Nuevo registro
        </button>
      </header>

      {aviso && (
        <div className="ms-notice ms-notice-success" role="status">
          {aviso}
        </div>
      )}
      {error && <ErrorMessage mensaje={error} onReintentar={cargar} />}

      <div className="ms-tabs" role="tablist" aria-label="Catálogos">
        {TABS.map((item) => (
          <button
            key={item.clave}
            type="button"
            role="tab"
            aria-selected={tab === item.clave}
            className={`ms-tab${tab === item.clave ? ' is-active' : ''}`}
            onClick={() => setTab(item.clave)}
          >
            {item.etiqueta}
          </button>
        ))}
      </div>

      {cargando ? (
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '26px 0', color: 'var(--muted)' }}>
          <Spinner size={18} /> Cargando catálogos…
        </div>
      ) : (
        <div className="ms-table-wrap">
          <table className="ms-table">
            <thead>
              <tr>
                {tab === 'colores' && <th>Muestra</th>}
                <th>Nombre</th>
                {tab === 'colores' && <th>Hex</th>}
                {tab === 'acabados' && (
                  <>
                    <th>Roughness</th>
                    <th>Metalness</th>
                    <th>Clearcoat</th>
                  </>
                )}
                {(tab === 'marcas' || tab === 'categorias') && <th>Motocicletas</th>}
                {tab !== 'acabados' && <th>Estado</th>}
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  {tab === 'colores' && (
                    <td>
                      <span
                        className="ms-swatch-dot"
                        style={{ background: item.codigoHex }}
                        aria-hidden="true"
                      />
                    </td>
                  )}
                  <td>
                    <strong>{item.nombre}</strong>
                  </td>
                  {tab === 'colores' && <td className="ms-mono">{item.codigoHex}</td>}
                  {tab === 'acabados' && (
                    <>
                      <td>{Number(item.roughness).toFixed(2)}</td>
                      <td>{Number(item.metalness).toFixed(2)}</td>
                      <td>{Number(item.clearcoat).toFixed(2)}</td>
                    </>
                  )}
                  {(tab === 'marcas' || tab === 'categorias') && (
                    <td>{item.totalVehiculos}</td>
                  )}
                  {tab !== 'acabados' && (
                    <td>
                      <span
                        className={`ms-badge ${
                          item.activo ? 'ms-badge-success' : 'ms-badge-muted'
                        }`}
                      >
                        {item.activo ? 'activo' : 'inactivo'}
                      </span>
                    </td>
                  )}
                  <td>
                    <div className="ms-table-actions">
                      <button
                        type="button"
                        className="ms-btn ms-btn-ghost ms-btn-sm"
                        onClick={() => abrirEditar(item)}
                      >
                        Editar
                      </button>
                      {tab === 'acabados' ? (
                        <button
                          type="button"
                          className="ms-btn ms-btn-danger ms-btn-sm"
                          onClick={() => setParaEliminarAcabado(item)}
                        >
                          Eliminar
                        </button>
                      ) : (
                        <button
                          type="button"
                          className={`ms-btn ms-btn-sm ${
                            item.activo ? 'ms-btn-danger' : 'ms-btn-secondary'
                          }`}
                          onClick={() => alternarActivo(item)}
                        >
                          {item.activo ? 'Desactivar' : 'Activar'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AdminFormModal
        abierto={Boolean(formulario)}
        titulo={
          formulario?.id
            ? `Editar ${TABS.find((item) => item.clave === formulario?.tipo)?.etiqueta || ''}`
            : `Nuevo registro · ${TABS.find((item) => item.clave === formulario?.tipo)?.etiqueta || ''}`
        }
        onSubmit={guardar}
        onCancelar={() => setFormulario(null)}
        enviando={guardando}
        error={errorFormulario}
      >
        <div className="ms-field">
          <label className="ms-label" htmlFor="catalogo-nombre">
            Nombre
          </label>
          <input
            id="catalogo-nombre"
            className="ms-input"
            value={formulario?.datos.nombre || ''}
            onChange={cambiarCampo('nombre')}
          />
        </div>

        {formulario?.tipo === 'colores' && (
          <div className="ms-field">
            <label className="ms-label" htmlFor="catalogo-hex">
              Código hexadecimal
            </label>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <input
                type="color"
                aria-label="Selector de color"
                value={/^#[0-9A-Fa-f]{6}$/.test(formulario?.datos.codigoHex || '') ? formulario.datos.codigoHex : '#ff6b1a'}
                onChange={cambiarCampo('codigoHex')}
                style={{ width: 52, height: 42, background: 'transparent', border: 'none' }}
              />
              <input
                id="catalogo-hex"
                className="ms-input"
                value={formulario?.datos.codigoHex || ''}
                onChange={cambiarCampo('codigoHex')}
                placeholder="#RRGGBB"
              />
            </div>
          </div>
        )}

        {formulario?.tipo === 'acabados' && (
          <div className="ms-three-col">
            {['roughness', 'metalness', 'clearcoat'].map((campo) => (
              <div key={campo} className="ms-field">
                <label className="ms-label" htmlFor={`acabado-${campo}`}>
                  {campo}
                </label>
                <input
                  id={`acabado-${campo}`}
                  className="ms-input"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={formulario?.datos[campo] ?? 0}
                  onChange={cambiarCampo(campo)}
                />
              </div>
            ))}
          </div>
        )}
      </AdminFormModal>

      <ModalConfirmacion
        abierto={Boolean(paraEliminarAcabado)}
        titulo="Eliminar acabado"
        mensaje={`Se eliminará el acabado "${paraEliminarAcabado?.nombre || ''}". Si está en uso por componentes, el servidor rechazará la operación.`}
        textoConfirmar={eliminando ? 'Eliminando…' : 'Eliminar'}
        cargando={eliminando}
        variante="danger"
        onConfirmar={eliminarAcabado}
        onCancelar={() => setParaEliminarAcabado(null)}
      />
    </div>
  );
}
