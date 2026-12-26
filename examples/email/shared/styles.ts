export const styles = {
  body: {
    backgroundColor: '#f3f4f6',
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  },
  container: {
    backgroundColor: '#ffffff',
    margin: '0 auto',
    padding: '32px 40px',
    borderRadius: '8px',
  },
  heading: { color: '#111827', fontSize: '28px', fontWeight: 700, margin: '24px 0 16px' },
  text: { color: '#374151', fontSize: '16px', lineHeight: '26px' },
  actions: { padding: '12px 0 20px' },
  button: {
    backgroundColor: '#0f766e',
    borderRadius: '6px',
    color: '#ffffff',
    fontSize: '15px',
    fontWeight: 600,
    padding: '12px 20px',
    textDecoration: 'none',
  },
  link: { color: '#0f766e' },
  hr: { borderColor: '#e5e7eb', margin: '28px 0' },
  footer: { color: '#6b7280', fontSize: '12px', lineHeight: '18px' },
} as const;

export const receipt = {
  label: { color: '#6b7280', fontSize: '12px', margin: '0' },
  value: { color: '#111827', fontSize: '14px', margin: '0' },
  item: { padding: '12px 0', borderTop: '1px solid #e5e7eb' },
  thumb: { borderRadius: '6px' },
  name: { color: '#111827', fontSize: '14px', fontWeight: 600, margin: '0' },
  detail: { color: '#6b7280', fontSize: '12px', margin: '0' },
  price: { color: '#111827', fontSize: '14px', margin: '0', textAlign: 'right' },
  total: { color: '#111827', fontSize: '16px', fontWeight: 700, margin: '0', textAlign: 'right' },
} as const;

export const newsletter = {
  image: { borderRadius: '8px', width: '100%' },
  subheading: { color: '#111827', fontSize: '20px', fontWeight: 700 },
  column: { padding: '0 8px', verticalAlign: 'top', width: '50%' },
  title: { color: '#111827', fontSize: '16px', fontWeight: 600, margin: '12px 0 4px' },
  summary: { color: '#374151', fontSize: '14px', lineHeight: '22px', margin: '0' },
} as const;

export const code = {
  backgroundColor: '#f3f4f6',
  borderRadius: '4px',
  color: '#111827',
  fontSize: '18px',
  letterSpacing: '4px',
  padding: '4px 8px',
} as const;

export const alert = {
  heading: { color: '#111827', fontSize: '28px', fontWeight: 700 },
  details: { borderRadius: '8px', margin: '8px 0 24px' },
  label: { color: '#6b7280', fontSize: '14px', padding: '8px 12px' },
  value: { color: '#111827', fontSize: '14px', fontWeight: 600, padding: '8px 12px' },
  outlook: { color: '#374151', fontSize: '14px', margin: '0 0 16px' },
} as const;

export const darkMode = `@media (prefers-color-scheme: dark) {
  .dark-body, .dark-body > table > tbody > tr > td { background-color: #111827 !important; }
  .dark-card { background-color: #1f2937 !important; }
  .dark-text, .dark-card p, .dark-card td { color: #f9fafb !important; }
  .dark-card p a { color: #5eead4 !important; }
}`;
