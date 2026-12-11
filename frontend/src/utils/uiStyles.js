export const colors = {
  bg: '#070b10',
  surface: '#0f1720',
  surface2: '#131d28',
  border: 'rgba(148, 173, 200, 0.16)',
  borderStrong: 'rgba(148, 173, 200, 0.3)',
  text: '#e8eef6',
  muted: '#93a4b8',
  accent: '#ff6b1a',
  accent2: '#38bdf8',
  success: '#34d399',
  danger: '#f87171',
  warning: '#fbbf24'
};

export const cx = (...values) => values.filter(Boolean).join(' ');

export const buttonClass = (variant = 'primary', extra = '') =>
  cx('ms-btn', `ms-btn-${variant}`, extra);

export const stack = (gap = 12) => ({ display: 'grid', gap });

export const row = (gap = 10) => ({
  display: 'flex',
  alignItems: 'center',
  gap,
  flexWrap: 'wrap'
});

export const sectionHeader = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 10,
  marginBottom: 14
};

export const panelTitle = {
  fontSize: 14.5,
  fontWeight: 700,
  letterSpacing: '0.01em'
};

export const mutedText = {
  color: colors.muted,
  fontSize: 13,
  lineHeight: 1.65
};

export const pageTitle = {
  fontSize: 'clamp(26px, 3.4vw, 40px)',
  fontWeight: 800,
  letterSpacing: '-0.02em',
  lineHeight: 1.12
};

export const pageSubtitle = {
  color: colors.muted,
  fontSize: 'clamp(13.5px, 1.4vw, 15.5px)',
  lineHeight: 1.65,
  maxWidth: 720
};

export const pageHeader = {
  display: 'grid',
  gap: 10,
  margin: '28px 0 24px'
};

export const tableActions = {
  display: 'flex',
  gap: 6,
  flexWrap: 'wrap'
};

export const emptyBox = {
  padding: '42px 20px',
  textAlign: 'center',
  border: '1px dashed var(--border-strong)',
  borderRadius: 16,
  color: colors.muted,
  background: 'rgba(148, 173, 200, 0.03)'
};

export const chartCard = {
  padding: 18,
  borderRadius: 16,
  border: '1px solid var(--border)',
  background: 'linear-gradient(160deg, rgba(255,107,26,0.12), rgba(56,189,248,0.06))'
};

export const formatCurrency = (value) =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(
    Number(value || 0)
  );
