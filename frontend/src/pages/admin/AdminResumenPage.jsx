import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../api/adminApi';
import { ErrorMessage } from '../../components/ErrorMessage';
import { FullPageSpinner } from '../../components/Spinner';

const tarjetas = [
  { clave: 'vehiculos', etiqueta: 'Motocicletas', detalle: (d) => `${d.vehiculosActivos} activas`, to: '/admin/vehiculos' },
  { clave: 'componentes', etiqueta: 'Componentes', detalle: () => 'piezas registradas', to: '/admin/componentes' },
  { clave: 'accesorios', etiqueta: 'Accesorios', detalle: () => 'en catálogo', to: '/admin/accesorios' },
  { clave: 'marcas', etiqueta: 'Marcas', detalle: () => 'fabricantes', to: '/admin/catalogos' },
  { clave: 'categorias', etiqueta: 'Categorías', detalle: () => 'estilos', to: '/admin/catalogos' },
  { clave: 'configuraciones', etiqueta: 'Diseños guardados', detalle: () => 'por usuarios', to: '/admin/vehiculos' },
  { clave: 'usuarios', etiqueta: 'Usuarios', detalle: () => 'cuentas registradas', to: '/admin/vehiculos' }
];

export function AdminResumenPage() {
  const [resumen, setResumen] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let activo = true;
    adminApi
      .resumen()
      .then((respuesta) => {
        if (activo) setResumen(respuesta.data);
      })
      .catch((err) => {
        if (activo) setError(err.message);
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, []);

  if (cargando) return <FullPageSpinner label="Cargando resumen administrativo…" />;

  return (
    <div>
      <header className="ms-admin-header">
        <div>
          <span className="ms-eyebrow">Administración</span>
          <h1>Resumen del sistema</h1>
          <p>Estado actual del catálogo, los modelos 3D y los diseños guardados por los usuarios.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to="/admin/vehiculos" className="ms-btn ms-btn-primary ms-btn-sm">
            Gestionar motocicletas
          </Link>
          <Link to="/admin/accesorios" className="ms-btn ms-btn-secondary ms-btn-sm">
            Compatibilidades
          </Link>
        </div>
      </header>

      {error && <ErrorMessage mensaje={error} titulo="No pudimos cargar el resumen" />}

      {resumen && (
        <>
          <div className="ms-stats-grid">
            {tarjetas.map((tarjeta) => (
              <Link key={tarjeta.clave} to={tarjeta.to} className="ms-stat-card">
                <span className="ms-stat-value">{Number(resumen[tarjeta.clave] ?? 0)}</span>
                <span className="ms-stat-label">{tarjeta.etiqueta}</span>
                <small>{tarjeta.detalle(resumen)}</small>
              </Link>
            ))}
          </div>

          <div className="ms-three-col" style={{ marginTop: 26 }}>
            <section className="ms-panel ms-panel-pad">
              <h2 className="ms-panel-title">Flujo recomendado</h2>
              <ol className="ms-ordered-list">
                <li>Crea o actualiza marcas, categorías, colores y acabados.</li>
                <li>Registra la motocicleta y sube su archivo .glb validado.</li>
                <li>Configura componentes editables y accesorios compatibles.</li>
                <li>Activa la motocicleta para que aparezca en el catálogo público.</li>
              </ol>
            </section>
            <section className="ms-panel ms-panel-pad">
              <h2 className="ms-panel-title">Reglas de integridad</h2>
              <ul className="ms-check-list">
                <li>Las motos con diseños guardados no se eliminan: se desactivan.</li>
                <li>Los accesorios incompatibles son rechazados por la API con 422.</li>
                <li>Los archivos .glb se validan por extensión, peso y firma binaria.</li>
                <li>Solo los administradores acceden a estas rutas (rol + JWT).</li>
              </ul>
            </section>
            <section className="ms-panel ms-panel-pad">
              <h2 className="ms-panel-title">Accesos rápidos</h2>
              <div style={{ display: 'grid', gap: 10 }}>
                <Link to="/admin/vehiculos" className="ms-quick-link">
                  Inventario de motocicletas <span>→</span>
                </Link>
                <Link to="/admin/catalogos" className="ms-quick-link">
                  Catálogos maestros <span>→</span>
                </Link>
                <Link to="/admin/componentes" className="ms-quick-link">
                  Componentes por vehículo <span>→</span>
                </Link>
                <Link to="/admin/accesorios" className="ms-quick-link">
                  Accesorios y compatibilidad <span>→</span>
                </Link>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
