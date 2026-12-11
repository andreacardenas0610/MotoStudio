import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useEditor3D } from '../hooks/useEditor3D';
import { useAuth } from '../hooks/useAuth';
import { useUnsavedChangesWarning } from '../hooks/useUnsavedChangesWarning';
import { vehiculosApi } from '../api/vehiculosApi';
import { configuracionesApi } from '../api/configuracionesApi';
import { coloresApi } from '../api/coloresApi';
import { EditorCanvas } from '../modules/editor3d/EditorCanvas';
import { ComponentSelectorPanel } from '../modules/personalizacion/ComponentSelectorPanel';
import { ColorFinishPanel } from '../modules/personalizacion/ColorFinishPanel';
import { AccessoriesPanel } from '../modules/personalizacion/AccessoriesPanel';
import { GuardarDisenoModal } from '../modules/configuraciones/GuardarDisenoModal';
import { ModalConfirmacion } from '../components/ModalConfirmacion';
import { ErrorMessage } from '../components/ErrorMessage';
import { FullPageSpinner } from '../components/Spinner';

const DRAFT_KEY = 'motostudio_draft';

function leerBorrador() {
  try {
    const crudo = sessionStorage.getItem(DRAFT_KEY);
    return crudo ? JSON.parse(crudo) : null;
  } catch {
    return null;
  }
}

function guardarBorradorEnSesion(datos) {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(datos));
  } catch {
    /* sessionStorage no disponible */
  }
}

function limpiarBorrador() {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    /* sessionStorage no disponible */
  }
}

function colorMasCercano(colores, hex) {
  if (!colores?.length) return null;
  const objetivo = hex?.replace('#', '') || '000000';
  const aRgb = (valor) => [
    parseInt(valor.slice(0, 2), 16),
    parseInt(valor.slice(2, 4), 16),
    parseInt(valor.slice(4, 6), 16)
  ];
  const [r1, g1, b1] = aRgb(objetivo);
  let mejor = colores[0];
  let mejorDistancia = Infinity;
  for (const color of colores) {
    const [r2, g2, b2] = aRgb(color.codigoHex.replace('#', ''));
    const distancia = (r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2;
    if (distancia < mejorDistancia) {
      mejorDistancia = distancia;
      mejor = color;
    }
  }
  return mejor;
}

export function EditorPage() {
  const { vehiculoId } = useParams();
  const [searchParams] = useSearchParams();
  const disenoId = searchParams.get('diseno');
  const editor = useEditor3D();
  const { autenticado } = useAuth();
  const navigate = useNavigate();
  const canvasRef = useRef(null);
  const draftAplicadoRef = useRef(false);

  const [cargandoPagina, setCargandoPagina] = useState(true);
  const [errorCarga, setErrorCarga] = useState(null);
  const [intentoCarga, setIntentoCarga] = useState(0);
  const [aviso, setAviso] = useState(null);
  const [piezaBloqueada, setPiezaBloqueada] = useState(null);
  const [formato, setFormato] = useState('png');
  const [aplicandoColor, setAplicandoColor] = useState(false);

  const [guardarAbierto, setGuardarAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState(null);
  const [confirmarRestablecer, setConfirmarRestablecer] = useState(false);
  const [authAbierto, setAuthAbierto] = useState(false);
  const [salidaAutorizada, setSalidaAutorizada] = useState(false);
  const [destinoSalida, setDestinoSalida] = useState(null);

  const blocker = useUnsavedChangesWarning(
    editor.hasUnsavedChanges && !salidaAutorizada
  );

  useEffect(() => {
    let cancelado = false;

    (async () => {
      setCargandoPagina(true);
      setErrorCarga(null);
      try {
        let diseno = null;
        if (disenoId && autenticado) {
          try {
            const respuesta = await configuracionesApi.obtener(disenoId);
            diseno = respuesta.data;
          } catch (error) {
            if (!cancelado) {
              setAviso(`No pudimos abrir el diseño guardado: ${error.message}`);
            }
          }
        }
        if (cancelado) return;

        let id = vehiculoId ? Number(vehiculoId) : null;
        if (diseno) id = diseno.vehiculoId;

        if (!id) {
          const respuesta = await vehiculosApi.listar();
          if (cancelado) return;
          if (!respuesta.data.vehiculos.length) {
            setErrorCarga('No hay motocicletas activas con modelo 3D disponible.');
            return;
          }
          navigate(`/editor/${respuesta.data.vehiculos[0].id}`, { replace: true });
          return;
        }

        const borrador = autenticado && !diseno ? leerBorrador() : null;
        const debeAplicarBorrador =
          Boolean(borrador) &&
          Number(borrador.vehiculoId) === id &&
          !draftAplicadoRef.current;

        if (!editor.vehiculo || editor.vehiculo.id !== id || diseno || debeAplicarBorrador) {
          await editor.cargarVehiculo(id, diseno);
          if (cancelado) return;
          if (debeAplicarBorrador) {
            draftAplicadoRef.current = true;
            editor.aplicarBorrador(borrador);
            limpiarBorrador();
            setAviso('Recuperamos el borrador que tenías antes de iniciar sesión.');
          }
        }
      } catch (error) {
        if (!cancelado) setErrorCarga(error.message);
      } finally {
        if (!cancelado) setCargandoPagina(false);
      }
    })();

    return () => {
      cancelado = true;
    };
  }, [vehiculoId, disenoId, autenticado, intentoCarga]);

  useEffect(() => {
    if (!aviso) return undefined;
    const temporizador = setTimeout(() => setAviso(null), 6000);
    return () => clearTimeout(temporizador);
  }, [aviso]);

  useEffect(() => {
    if (!piezaBloqueada) return undefined;
    const temporizador = setTimeout(() => setPiezaBloqueada(null), 3800);
    return () => clearTimeout(temporizador);
  }, [piezaBloqueada]);

  useEffect(() => {
    if (!destinoSalida) return undefined;
    const temporizador = setTimeout(() => {
      navigate(destinoSalida, {
        state: { from: `/editor/${editor.vehiculo?.id ?? vehiculoId ?? ''}` }
      });
    }, 40);
    return () => clearTimeout(temporizador);
  }, [destinoSalida]);

  const colores = editor.vehiculo?.colores || [];
  const acabados = editor.vehiculo?.acabados || [];
  const bloqueadas = useMemo(
    () => editor.vehiculo?.componentes.filter((componente) => !componente.editable) || [],
    [editor.vehiculo]
  );

  const componenteSeleccionado = editor.componenteSeleccionado;
  const componentesSeleccionados = editor.componentesSeleccionados;
  const estadoSeleccionado = componenteSeleccionado
    ? editor.estadoPieza(componenteSeleccionado)
    : null;
  const destinoSeleccion =
    componentesSeleccionados.length === 1
      ? componenteSeleccionado.etiquetaVisible.toLowerCase()
      : `${componentesSeleccionados.length} piezas seleccionadas`;

  const colorSeleccionadoId = useMemo(() => {
    if (!estadoSeleccionado) return null;
    const personalizado = componenteSeleccionado
      ? editor.personalizacion[componenteSeleccionado.id]?.colorId
      : null;
    if (personalizado) return personalizado;
    return (
      colores.find(
        (color) => color.codigoHex.toLowerCase() === estadoSeleccionado.colorHex.toLowerCase()
      )?.id ?? null
    );
  }, [estadoSeleccionado, componenteSeleccionado, editor.personalizacion, colores]);

  const construirDetalles = useCallback(() => {
    if (editor.detalles.length > 0) return editor.detalles;
    const componente = componenteSeleccionado || editor.componentesEditables[0];
    if (!componente) return [];
    const color =
      colores.find(
        (item) => item.codigoHex.toLowerCase() === componente.colorBaseHex.toLowerCase()
      ) || colorMasCercano(colores, componente.colorBaseHex);
    const acabado = acabados.find((item) => item.id === componente.acabadoBaseId) || acabados[0];
    if (!color || !acabado) return [];
    return [{ componenteId: componente.id, colorId: color.id, acabadoId: acabado.id }];
  }, [
    editor.detalles,
    editor.componentesEditables,
    componenteSeleccionado,
    colores,
    acabados
  ]);

  const solicitarGuardar = () => {
    if (!editor.vehiculo) return;
    if (!autenticado) {
      setAuthAbierto(true);
      return;
    }
    setErrorGuardar(null);
    setGuardarAbierto(true);
  };

  const ejecutarGuardar = async (nombre) => {
    setGuardando(true);
    setErrorGuardar(null);
    try {
      const detalles = construirDetalles();
      if (detalles.length === 0) {
        throw new Error('Aplica al menos un color a una pieza antes de guardar el diseño.');
      }
      const payload = {
        vehiculoId: editor.vehiculo.id,
        nombreDiseno: nombre,
        accesoriosActivos: editor.accesoriosActivos,
        detalles
      };
      const respuesta = editor.disenoId
        ? await configuracionesApi.actualizar(editor.disenoId, payload)
        : await configuracionesApi.crear(payload);

      editor.marcarGuardado({
        id: respuesta.data.id,
        nombreDiseno: respuesta.data.nombreDiseno
      });
      setGuardarAbierto(false);
      setAviso(`Diseño "${respuesta.data.nombreDiseno}" guardado. Puedes verlo en Mis Diseños.`);
    } catch (error) {
      const detalle = error.errors?.length ? ` ${error.errors.join(' ')}` : '';
      setErrorGuardar(`${error.message}${detalle}`);
    } finally {
      setGuardando(false);
    }
  };

  const aplicarColorPersonalizado = async (hex) => {
    if (!componentesSeleccionados.length) return;
    setAplicandoColor(true);
    try {
      const respuesta = await coloresApi.crearPersonalizado(hex);
      editor.aplicarColor(editor.componentesSeleccionadosIds, respuesta.data);
      setAviso(
        `Color personalizado ${respuesta.data.codigoHex} aplicado a ${destinoSeleccion}.`
      );
    } catch (error) {
      setAviso(error.message);
    } finally {
      setAplicandoColor(false);
    }
  };

  const solicitarRestablecer = () => {
    if (!editor.hasUnsavedChanges) {
      setAviso('El diseño ya está en su estado original de fábrica.');
      editor.restablecer();
      return;
    }
    setConfirmarRestablecer(true);
  };

  const descargarImagen = () => {
    try {
      canvasRef.current?.descargarImagen(formato);
      setAviso(`Imagen ${formato.toUpperCase()} descargada con la vista actual del visor.`);
    } catch (error) {
      setAviso(error.message);
    }
  };

  const iniciarSesionParaGuardar = () => {
    if (!editor.vehiculo) return;
    guardarBorradorEnSesion({
      vehiculoId: editor.vehiculo.id,
      nombreDiseno: editor.nombreDiseno,
      personalizacion: editor.personalizacion,
      accesoriosActivos: editor.accesoriosActivos
    });
    setAuthAbierto(false);
    setSalidaAutorizada(true);
    setDestinoSalida('/login');
  };

  if (cargandoPagina && !editor.vehiculo) {
    return (
      <div className="ms-container">
        <FullPageSpinner label="Preparando el editor 3D…" />
      </div>
    );
  }

  if (errorCarga && !editor.vehiculo) {
    return (
      <div className="ms-container" style={{ padding: '50px 0' }}>
        <ErrorMessage
          titulo="No pudimos abrir el editor"
          mensaje={errorCarga}
          onReintentar={() => setIntentoCarga((valor) => valor + 1)}
        />
        <div style={{ marginTop: 16 }}>
          <Link to="/catalogo" className="ms-btn ms-btn-secondary">
            Volver al catálogo
          </Link>
        </div>
      </div>
    );
  }

  if (!editor.vehiculo) return null;

  return (
    <div className="ms-container ms-editor-container">
      <div className="ms-editor-topbar">
        <div className="ms-editor-title">
          <Link to="/catalogo" className="ms-link-muted">
            ← Catálogo
          </Link>
          <h1>
            {editor.vehiculo.marca.nombre} {editor.vehiculo.modelo}
            <span className="ms-editor-year">{editor.vehiculo.anio}</span>
          </h1>
          <p>
            {editor.nombreDiseno ? `Diseño: ${editor.nombreDiseno}` : 'Diseño sin guardar'}
            {editor.hasUnsavedChanges && (
              <span className="ms-badge ms-badge-warning" style={{ marginLeft: 10 }}>
                Cambios sin guardar
              </span>
            )}
          </p>
        </div>

        <div className="ms-editor-actions">
          <div className="ms-download-group">
            <select
              className="ms-select ms-select-compact"
              value={formato}
              onChange={(event) => setFormato(event.target.value)}
              aria-label="Formato de imagen"
            >
              <option value="png">PNG</option>
              <option value="jpg">JPG</option>
            </select>
            <button
              type="button"
              className="ms-btn ms-btn-secondary ms-btn-sm"
              onClick={descargarImagen}
            >
              Descargar
            </button>
          </div>
          <button
            type="button"
            className="ms-btn ms-btn-ghost ms-btn-sm"
            onClick={solicitarRestablecer}
          >
            Restablecer
          </button>
          <button
            type="button"
            className="ms-btn ms-btn-primary ms-btn-sm"
            onClick={solicitarGuardar}
          >
            Guardar diseño
          </button>
        </div>
      </div>

      {aviso && (
        <div className="ms-notice ms-notice-success" role="status" aria-live="polite">
          {aviso}
        </div>
      )}

      {errorCarga && (
        <div style={{ marginBottom: 14 }}>
          <ErrorMessage mensaje={errorCarga} onReintentar={() => setIntentoCarga((v) => v + 1)} />
        </div>
      )}

      {piezaBloqueada && (
        <div className="ms-notice ms-notice-info" role="status">
          <strong>{piezaBloqueada.etiquetaVisible}</strong> está bloqueada por el administrador y no
          puede personalizarse.
        </div>
      )}

      <div className="ms-editor-grid">
        <aside className="ms-editor-sidebar ms-editor-sidebar-left">
          <ComponentSelectorPanel
            componentes={editor.componentesEditables}
            bloqueadas={bloqueadas}
            seleccionadosIds={editor.componentesSeleccionadosIds}
            onSeleccionar={editor.seleccionarComponente}
            onSeleccionarTodos={editor.seleccionarTodosComponentes}
            onLimpiarSeleccion={editor.limpiarSeleccionComponentes}
            estadoPieza={editor.estadoPieza}
          />
        </aside>

        <section className="ms-editor-stage" aria-label="Visor 3D del vehículo">
          <EditorCanvas
            ref={canvasRef}
            vehiculo={editor.vehiculo}
            personalizacion={editor.personalizacion}
            accesoriosActivos={editor.accesoriosActivos}
            componentesSeleccionadosIds={editor.componentesSeleccionadosIds}
            onSelectComponente={editor.seleccionarComponente}
            onPiezaBloqueada={(componente) => setPiezaBloqueada(componente)}
          />
          <div className="ms-editor-summary">
            <span>{editor.vehiculo.componentes.length} piezas en el modelo</span>
            <span>{editor.totalPersonalizado} personalizadas</span>
            <span>{editor.accesoriosActivos.length} accesorios activos</span>
          </div>
        </section>

        <aside className="ms-editor-sidebar ms-editor-sidebar-right">
          <ColorFinishPanel
            componente={componenteSeleccionado}
            componentes={componentesSeleccionados}
            colores={colores}
            acabados={acabados}
            estado={estadoSeleccionado || {}}
            colorSeleccionadoId={colorSeleccionadoId}
            aplicandoColor={aplicandoColor}
            onColor={(color) => {
              if (!componentesSeleccionados.length) return;
              const aplicado = editor.aplicarColor(editor.componentesSeleccionadosIds, color);
              if (!aplicado) {
                setAviso('El color seleccionado no es válido.');
                return;
              }
              setAviso(`Color ${color.nombre} aplicado a ${destinoSeleccion}.`);
            }}
            onColorPersonalizado={aplicarColorPersonalizado}
            onAcabado={(acabado) => {
              if (!componentesSeleccionados.length) return;
              editor.aplicarAcabado(editor.componentesSeleccionadosIds, acabado);
              setAviso(`Acabado ${acabado.nombre} aplicado a ${destinoSeleccion}.`);
            }}
          />
          <AccessoriesPanel
            accesorios={editor.vehiculo.accesorios}
            activos={editor.accesoriosActivos}
            onAlternar={editor.alternarAccesorio}
          />
        </aside>
      </div>

      <GuardarDisenoModal
        abierto={guardarAbierto}
        nombreInicial={
          editor.nombreDiseno ||
          `${editor.vehiculo.marca.nombre} ${editor.vehiculo.modelo} personalizada`
        }
        esActualizacion={Boolean(editor.disenoId)}
        guardando={guardando}
        error={errorGuardar}
        onGuardar={ejecutarGuardar}
        onCancelar={() => setGuardarAbierto(false)}
      />

      <ModalConfirmacion
        abierto={confirmarRestablecer}
        titulo="Restablecer diseño"
        mensaje="Se quitarán todos los colores, acabados y accesorios aplicados y volverás al estado original de fábrica. Esta acción no se puede deshacer."
        textoConfirmar="Sí, restablecer"
        textoCancelar="Cancelar"
        variante="danger"
        onConfirmar={() => {
          editor.restablecer();
          setConfirmarRestablecer(false);
          setAviso('Diseño restablecido al estado original.');
        }}
        onCancelar={() => setConfirmarRestablecer(false)}
      />

      <ModalConfirmacion
        abierto={authAbierto}
        titulo="Inicia sesión para guardar"
        mensaje="Como visitante puedes personalizar libremente, pero para guardar un diseño necesitas una cuenta. Tu trabajo actual se conservará como borrador y se recuperará al volver."
        textoConfirmar="Iniciar sesión"
        textoCancelar="Seguir como visitante"
        onConfirmar={iniciarSesionParaGuardar}
        onCancelar={() => setAuthAbierto(false)}
      >
        <p className="ms-panel-hint" style={{ marginTop: 14 }}>
          ¿Aún no tienes cuenta?{' '}
          <Link to="/registro" className="ms-link-accent">
            Regístrate aquí
          </Link>
          . El borrador también se conserva.
        </p>
      </ModalConfirmacion>

      {blocker.state === 'blocked' && (
        <ModalConfirmacion
          abierto
          titulo="Cambios sin guardar"
          mensaje="Vas a salir del editor con cambios que no has guardado. Si continúas se perderán."
          textoConfirmar="Descartar y salir"
          textoCancelar="Seguir editando"
          variante="danger"
          onConfirmar={() => blocker.proceed()}
          onCancelar={() => blocker.reset()}
        />
      )}
    </div>
  );
}
