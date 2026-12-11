import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { vehiculosApi } from '../api/vehiculosApi';
import { MotoCard } from '../modules/catalogo/MotoCard';
import { Spinner } from '../components/Spinner';
import { pageTitle } from '../utils/uiStyles';

const beneficios = [
  {
    titulo: 'Explora en 3D',
    texto: 'Gira, acerca y revisa cada ángulo con vistas de cámara predeterminadas y controles fluidos.',
    icono: '◈'
  },
  {
    titulo: 'Personaliza al instante',
    texto: 'Cambia color y acabado de las piezas habilitadas y observa el resultado sin recargar la página.',
    icono: '◐'
  },
  {
    titulo: 'Guarda tus diseños',
    texto: 'Crea una cuenta, guarda combinaciones, retómalas cuando quieras y descarga una captura.',
    icono: '❏'
  }
];

const pasos = [
  { numero: '01', titulo: 'Elige tu moto', texto: 'Filtra el catálogo por marca o estilo y abre el modelo que quieras personalizar.' },
  { numero: '02', titulo: 'Juega con el diseño', texto: 'Selecciona una pieza editable, aplica colores de la paleta y acabados mate, brillante o metálico.' },
  { numero: '03', titulo: 'Guarda y comparte', texto: 'Guarda el diseño en tu cuenta, reábrelo más tarde o descarga una imagen del resultado.' }
];

export function InicioPage() {
  const [vehiculos, setVehiculos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let activo = true;
    vehiculosApi
      .listar()
      .then((respuesta) => {
        if (activo) setVehiculos(respuesta.data.vehiculos.slice(0, 3));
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

  return (
    <div className="ms-container">
      <section className="ms-hero-grid" style={{ padding: '34px 0 10px' }}>
        <div className="ms-hero-copy">
          <span className="ms-eyebrow">Editor 3D en tiempo real</span>
          <h1 style={{ ...pageTitle, fontSize: 'clamp(34px, 5vw, 58px)' }}>
            Diseña tu moto
            <br />
            <span className="ms-text-gradient">antes de encenderla.</span>
          </h1>
          <p style={{ color: 'var(--muted)', fontSize: 15.5, lineHeight: 1.7, maxWidth: 560 }}>
            MotoStudio te permite explorar motocicletas en un visor 3D interactivo y probar
            colores, acabados y accesorios compatibles. Visualiza el resultado antes de tocar el
            taller.
          </p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 8 }}>
            <Link to="/catalogo" className="ms-btn ms-btn-primary">
              Explorar catálogo
              <span aria-hidden="true">→</span>
            </Link>
            <Link to="/editor" className="ms-btn ms-btn-secondary">
              Abrir editor 3D
            </Link>
          </div>
          <dl className="ms-hero-stats">
            <div>
              <dt>Modelos activos</dt>
              <dd>{cargando ? '—' : vehiculos.length ? `${vehiculos.length}+` : '0'}</dd>
            </div>
            <div>
              <dt>Piezas editables</dt>
              <dd>5</dd>
            </div>
            <div>
              <dt>Acabados PBR</dt>
              <dd>3</dd>
            </div>
          </dl>
        </div>

        <div className="ms-hero-visual" aria-hidden="true">
          <div className="ms-hero-glow" />
          <img src="/assets/motos/fz250.svg" alt="" className="ms-hero-bike" />
          <div className="ms-floating-chip" style={{ top: '12%', left: '3%' }}>
            <span className="ms-dot ms-dot-accent" /> Color y acabado en vivo
          </div>
          <div className="ms-floating-chip" style={{ bottom: '16%', right: '3%' }}>
            <span className="ms-dot ms-dot-info" /> Rotación 360° y zoom
          </div>
          <div className="ms-floating-chip" style={{ bottom: '2%', left: '8%' }}>
            <span className="ms-dot ms-dot-success" /> Accesorios compatibles
          </div>
        </div>
      </section>

      <section style={{ padding: '54px 0 10px' }}>
        <div className="ms-section-heading">
          <div>
            <span className="ms-eyebrow">Cómo funciona</span>
            <h2 style={{ fontSize: 'clamp(22px, 3vw, 30px)', margin: '6px 0 0' }}>
              Tres pasos para ver tu idea hecha realidad
            </h2>
          </div>
        </div>
        <div className="ms-three-col" style={{ marginTop: 22 }}>
          {beneficios.map((beneficio) => (
            <article key={beneficio.titulo} className="ms-card ms-feature-card">
              <span className="ms-feature-icon" aria-hidden="true">
                {beneficio.icono}
              </span>
              <h3>{beneficio.titulo}</h3>
              <p>{beneficio.texto}</p>
            </article>
          ))}
        </div>
      </section>

      <section style={{ padding: '46px 0 10px' }}>
        <div className="ms-section-heading">
          <div>
            <span className="ms-eyebrow">Catálogo destacado</span>
            <h2 style={{ fontSize: 'clamp(22px, 3vw, 30px)', margin: '6px 0 0' }}>
              Motocicletas listas para personalizar
            </h2>
          </div>
          <Link to="/catalogo" className="ms-btn ms-btn-ghost ms-btn-sm">
            Ver todas
          </Link>
        </div>

        {cargando && (
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', color: 'var(--muted)', padding: '26px 0' }}>
            <Spinner size={18} />
            Cargando motocicletas…
          </div>
        )}
        {error && !cargando && (
          <p style={{ color: 'var(--muted)' }}>
            No pudimos cargar el catálogo en este momento. Verifica que el backend esté activo.
          </p>
        )}
        {!cargando && !error && (
          <div className="ms-cards-grid" style={{ marginTop: 20 }}>
            {vehiculos.map((vehiculo) => (
              <MotoCard key={vehiculo.id} vehiculo={vehiculo} />
            ))}
          </div>
        )}
      </section>

      <section style={{ padding: '46px 0 10px' }}>
        <div className="ms-steps">
          {pasos.map((paso) => (
            <div key={paso.numero} className="ms-step">
              <span className="ms-step-number">{paso.numero}</span>
              <div>
                <strong>{paso.titulo}</strong>
                <p>{paso.texto}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section style={{ padding: '40px 0 60px' }}>
        <div className="ms-cta-band">
          <div>
            <h2 style={{ margin: '0 0 8px', fontSize: 'clamp(22px, 3vw, 30px)' }}>
              Tu próxima modificación empieza en pantalla
            </h2>
            <p style={{ margin: 0, color: 'var(--muted)', maxWidth: 560 }}>
              Prueba combinaciones sin compromiso. Si te gusta el resultado, crea una cuenta y
              consérvalo en tu galería de diseños.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link to="/editor" className="ms-btn ms-btn-primary">
              Personalizar ahora
            </Link>
            <Link to="/registro" className="ms-btn ms-btn-secondary">
              Crear cuenta gratis
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
