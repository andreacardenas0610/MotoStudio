export function ErrorMessage({ mensaje, errores = [], onReintentar, titulo = 'Ocurrió un problema' }) {
  if (!mensaje && errores.length === 0) return null;
  return (
    <div
      role="alert"
      style={{
        display: 'grid',
        gap: 8,
        padding: '14px 16px',
        borderRadius: 14,
        border: '1px solid rgba(248,113,113,0.4)',
        background: 'rgba(248,113,113,0.08)',
        color: '#ffd7d7'
      }}
    >
      <strong style={{ fontSize: 14 }}>{titulo}</strong>
      {mensaje && <span style={{ fontSize: 13.5, lineHeight: 1.55 }}>{mensaje}</span>}
      {errores.length > 0 && (
        <ul style={{ margin: '2px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.6 }}>
          {errores.map((error, indice) => (
            <li key={`${error}-${indice}`}>{error}</li>
          ))}
        </ul>
      )}
      {onReintentar && (
        <div style={{ marginTop: 4 }}>
          <button type="button" className="ms-btn ms-btn-secondary ms-btn-sm" onClick={onReintentar}>
            Reintentar
          </button>
        </div>
      )}
    </div>
  );
}
