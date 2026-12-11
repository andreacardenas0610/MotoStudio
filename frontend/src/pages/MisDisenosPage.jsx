import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { configuracionesApi } from '../api/configuracionesApi';
import { useAuth } from '../hooks/useAuth';
import { DisenoCard } from '../modules/configuraciones/DisenoCard';
import { ConfirmDeleteModal } from '../modules/configuraciones/ConfirmDeleteModal';
import { RenombrarDisenoModal } from '../modules/configuraciones/RenombrarDisenoModal';
import { EmptyState } from '../components/EmptyState';
import { ErrorMessage } from '../components/ErrorMessage';
import { Spinner } from '../components/Spinner';
import { pageHeader, pageSubtitle, pageTitle } from '../utils/uiStyles';

export function MisDisenosPage() {
  const { usuario } = useAuth();
  const [disenos, setDisenos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);

  const [paraRenombrar, setParaRenombrar] = useState(null);
  const [renombrando, setRenombrando] = useState(false);
  const [errorRenombrar, setErrorRenombrar] = useState(null);
  const [paraEliminar, setParaEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const [errorEliminar, setErrorEliminar] = useState(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const respuesta = await configuracionesApi.listar();
      setDisenos(respuesta.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const ejecutarRenombrar = async (nuevoNombre) => {
    if (!paraRenombrar) return;
    setRenombrando(true);
    setErrorRenombrar(null);
    try {
      const respuesta = await configuracionesApi.actualizar(paraRenombrar.id, {
        nombreDiseno: nuevoNombre
      });
      setDisenos((previos) =>
        previos.map((diseno) =>
          diseno.id === paraRenombrar.id
            ? { ...diseno, nombreDiseno: respuesta.data.nombreDiseno }
            : diseno
        )
      );
      setAviso('Diseño renombrado correctamente.');
      setParaRenombrar(null);
    } catch (err) {
      setErrorRenombrar(err.message);
    } finally {
      setRenombrando(false);
    }
  };

  const ejecutarEliminar = async () => {
    if (!paraEliminar) return;
    setEliminando(true);
    setErrorEliminar(null);
    try {
      await configuracionesApi.eliminar(paraEliminar.id);
      setDisenos((previos) => previos.filter((diseno) => diseno.id !== paraEliminar.id));
      setAviso('Diseño eliminado.');
      setParaEliminar(null);
    } catch (err) {
      setErrorEliminar(err.message);
    } finally {
      setEliminando(false);
    }
  };

  useEffect(() => {
    if (!aviso) return undefined;
    const temporizador = setTimeout(() => setAviso(null), 4000);
    return () => clearTimeout(temporizador);
  }, [aviso]);

  return (
    <div className="ms-container">
      <header style={{ ...pageHeader, gridTemplateColumns: '1fr auto', alignItems: 'center' }}>
        <div style={{ display: 'grid', gap: 10 }}>
          <span className="ms-eyebrow">Mi colección</span>
          <h1 style={pageTitle}>Hola, {usuario?.nombre?.split(' ')[0] || 'motociclista'}</h1>
          <p style={pageSubtitle}>
            Aquí viven tus diseños guardados. Ábrelos en el editor 3D, renómbralos o elimínalos
            cuando ya no los necesites.
          </p>
        </div>
        <Link to="/editor" className="ms-btn ms-btn-primary">
          Nuevo diseño
        </Link>
      </header>

      {aviso && (
        <div className="ms-notice ms-notice-success" role="status">
          {aviso}
        </div>
      )}

      {error && (
        <div style={{ marginBottom: 18 }}>
          <ErrorMessage mensaje={error} onReintentar={cargar} />
        </div>
      )}

      {cargando && (
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', color: 'var(--muted)', padding: '30px 0' }}>
          <Spinner size={18} /> Cargando tus diseños…
        </div>
      )}

      {!cargando && !error && disenos.length === 0 && (
        <EmptyState
          icono="❏"
          titulo="Todavía no tienes diseños guardados"
          descripcion="Abre el editor, personaliza una motocicleta y pulsa Guardar diseño para conservarla aquí."
          accion={
            <Link to="/catalogo" className="ms-btn ms-btn-primary">
              Elegir una motocicleta
            </Link>
          }
        />
      )}

      {!cargando && disenos.length > 0 && (
        <div className="ms-cards-grid">
          {disenos.map((diseno) => (
            <DisenoCard
              key={diseno.id}
              diseno={diseno}
              onRenombrar={(seleccionado) => {
                setErrorRenombrar(null);
                setParaRenombrar(seleccionado);
              }}
              onEliminar={(seleccionado) => {
                setErrorEliminar(null);
                setParaEliminar(seleccionado);
              }}
            />
          ))}
        </div>
      )}

      <RenombrarDisenoModal
        abierto={Boolean(paraRenombrar)}
        nombreActual={paraRenombrar?.nombreDiseno || ''}
        guardando={renombrando}
        error={errorRenombrar}
        onRenombrar={ejecutarRenombrar}
        onCancelar={() => setParaRenombrar(null)}
      />

      <ConfirmDeleteModal
        abierto={Boolean(paraEliminar)}
        diseno={paraEliminar}
        eliminando={eliminando}
        error={errorEliminar}
        onConfirmar={ejecutarEliminar}
        onCancelar={() => setParaEliminar(null)}
      />
    </div>
  );
}
