import { Outlet } from 'react-router-dom';
import { Navbar } from '../components/Navbar';

export function PublicLayout() {
  return (
    <div className="ms-app-shell">
      <a className="ms-skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <Navbar />
      <main id="contenido" className="ms-main">
        <Outlet />
      </main>
      <footer className="ms-footer">
        <div className="ms-container ms-footer-inner">
          <div>
            <strong>MotoStudio</strong>
            <p>Personaliza tu motocicleta en 3D antes de llevarla al taller.</p>
          </div>
          <div className="ms-footer-meta">
            <span>React · Three.js · Node.js · PostgreSQL</span>
            <span>Proyecto ADSO 2026</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
