export function Spinner({ size = 22, label = 'Cargando…' }) {
  return (
    <span
      role="status"
      aria-label={label}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
        borderRadius: '50%',
        border: '2px solid rgba(148,173,200,0.25)',
        borderTopColor: '#ff6b1a',
        animation: 'ms-spin 0.8s linear infinite',
        flexShrink: 0
      }}
    />
  );
}

export function FullPageSpinner({ label = 'Cargando MotoStudio…' }) {
  return (
    <div
      style={{
        minHeight: '52vh',
        display: 'grid',
        placeItems: 'center',
        gap: 14,
        color: 'var(--muted)',
        fontSize: 14
      }}
    >
      <div style={{ display: 'grid', justifyItems: 'center', gap: 12 }}>
        <Spinner size={32} label={label} />
        <span>{label}</span>
      </div>
    </div>
  );
}
