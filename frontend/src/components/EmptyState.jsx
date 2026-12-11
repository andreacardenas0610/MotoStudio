export function EmptyState({ titulo, descripcion, accion, icono }) {
  return (
    <div className="ms-empty">
      <div aria-hidden="true" style={{ fontSize: 30, marginBottom: 10, opacity: 0.9 }}>
        {icono || '◎'}
      </div>
      <h3 style={{ margin: '0 0 6px', fontSize: 17, color: 'var(--text)' }}>{titulo}</h3>
      {descripcion && (
        <p style={{ margin: '0 auto 16px', maxWidth: 460, color: 'var(--muted)', fontSize: 13.5, lineHeight: 1.65 }}>
          {descripcion}
        </p>
      )}
      {accion}
    </div>
  );
}
