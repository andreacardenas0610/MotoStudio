import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { vehiculosApi } from '../api/vehiculosApi';
import { MotoCard } from '../modules/catalogo/MotoCard';
import { CatalogoFiltros } from '../modules/catalogo/CatalogoFiltros';
import { EmptyState } from '../components/EmptyState';
import { ErrorMessage } from '../components/ErrorMessage';
import { Spinner } from '../components/Spinner';
import { pageHeader, pageSubtitle, pageTitle } from '../utils/uiStyles';

const filtrosVacios = { marcas: [], categorias: [] };

export function CatalogoPage() {
  const [valores, setValores] = useState({ q: '', marcaId: '', categoriaId: '' });
  const [qDebounced, setQDebounced] = useState('');
  const [vehiculos, setVehiculos] = useState([]);
  const [filtros, setFiltros] = useState(filtrosVacios);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const peticionRef = useRef(0);

  useEffect(() => {
    const temporizador = setTimeout(() => setQDebounced(valores.q.trim()), 320);
    return () => clearTimeout(temporizador);
  }, [valores.q]);

  useEffect(() => {
    const peticion = ++peticionRef.current;
    setCargando(true);
    setError(null);

    vehiculosApi
      .listar({ q: qDebounced, marcaId: valores.marcaId, categoriaId: valores.categoriaId })
      .then((respuesta) => {
        if (peticion !== peticionRef.current) return;
        setVehiculos(respuesta.data.vehiculos);
        setFiltros(respuesta.data.filtros);
      })
      .catch((err) => {
        if (peticion !== peticionRef.current) return;
        setError(err.message);
      })
      .finally(() => {
        if (peticion === peticionRef.current) setCargando(false);
      });
  }, [qDebounced, valores.marcaId, valores.categoriaId]);

  const hayFiltros = Boolean(qDebounced || valores.marcaId || valores.categoriaId);
  const resumen = useMemo(() => {
    if (cargando) return 'Buscando motocicletas…';
    if (vehiculos.length === 1) return '1 motocicleta disponible';
    return `${vehiculos.length} motocicletas disponibles`;
  }, [cargando, vehiculos.length]);

  return (
    <div className="ms-container">
      <header style={pageHeader}>
        <span className="ms-eyebrow">Catálogo</span>
        <h1 style={pageTitle}>Encuentra tu próxima motocicleta</h1>
        <p style={pageSubtitle}>
          Explora los modelos activos, filtra por marca o estilo y abre el editor 3D para
          personalizar cada pieza en tiempo real.
        </p>
      </header>

      <CatalogoFiltros
        valores={valores}
        filtros={filtros}
        onCambio={(cambio) => setValores((previo) => ({ ...previo, ...cambio }))}
        onLimpiar={() => setValores({ q: '', marcaId: '', categoriaId: '' })}
      />

      <div className="ms-section-title-row">
        <p className="ms-result-count" aria-live="polite">
          {cargando && <Spinner size={14} label="Cargando catálogo" />}
          {resumen}
        </p>
        <Link to="/" className="ms-link-muted">
          Volver al inicio
        </Link>
      </div>

      {error && (
        <div style={{ marginBottom: 18 }}>
          <ErrorMessage
            mensaje={error}
            onReintentar={() => setValores((previo) => ({ ...previo }))}
          />
        </div>
      )}

      {!error && !cargando && vehiculos.length === 0 && (
        <EmptyState
          titulo="No encontramos motocicletas con esos criterios"
          descripcion="Prueba con otro modelo, cambia la marca o elimina los filtros para ver todo el catálogo disponible."
          accion={
            hayFiltros ? (
              <button
                type="button"
                className="ms-btn ms-btn-secondary"
                onClick={() => setValores({ q: '', marcaId: '', categoriaId: '' })}
              >
                Limpiar búsqueda
              </button>
            ) : (
              <Link to="/editor" className="ms-btn ms-btn-primary">
                Ir al editor 3D
              </Link>
            )
          }
        />
      )}

      {!error && vehiculos.length > 0 && (
        <div className="ms-cards-grid" style={{ marginTop: 6 }}>
          {vehiculos.map((vehiculo) => (
            <MotoCard key={vehiculo.id} vehiculo={vehiculo} />
          ))}
        </div>
      )}

      {cargando && vehiculos.length === 0 && !error && (
        <div className="ms-cards-grid" aria-hidden="true">
          {[0, 1, 2].map((indice) => (
            <div key={indice} className="ms-card ms-skeleton-card" />
          ))}
        </div>
      )}
    </div>
  );
}
