import { Link } from 'react-router-dom';

const puntos = [
  'Explora y personaliza sin registrarte.',
  'Guarda hasta tus combinaciones favoritas.',
  'Descarga una imagen del diseño cuando quieras.',
  'Tus diseños son privados: solo tú los ves.'
];

export function AuthShell({ eyebrow, titulo, subtitulo, children, alterno }) {
  return (
    <div className="ms-container">
      <div className="ms-auth-grid">
        <section className="ms-auth-card ms-panel">
          <span className="ms-eyebrow">{eyebrow}</span>
          <h1 style={{ fontSize: 'clamp(24px, 3vw, 32px)', margin: '8px 0 6px', letterSpacing: '-0.02em' }}>
            {titulo}
          </h1>
          <p style={{ margin: '0 0 22px', color: 'var(--muted)', fontSize: 14, lineHeight: 1.6 }}>
            {subtitulo}
          </p>
          {children}
          {alterno}
        </section>

        <aside className="ms-auth-aside" aria-hidden="true">
          <div className="ms-auth-aside-inner">
            <Link to="/" className="ms-brand ms-brand-compact" tabIndex={-1}>
              <img src="/assets/favicon.svg" alt="" width="30" height="30" />
              <span>MotoStudio</span>
            </Link>
            <h2>Tu taller de diseño, sin compromiso.</h2>
            <ul>
              {puntos.map((punto) => (
                <li key={punto}>
                  <span className="ms-dot ms-dot-accent" />
                  {punto}
                </li>
              ))}
            </ul>
            <div className="ms-auth-visual">
              <img src="/assets/motos/dominar.svg" alt="" />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
