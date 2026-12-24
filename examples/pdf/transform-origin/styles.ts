// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/transform-origin

export const styles = {
  page: { padding: 40, backgroundColor: '#fafafa' },
  title: { fontSize: 18, fontWeight: 'bold', color: '#1a1a1a' },
  subtitle: { fontSize: 9, color: '#888', marginBottom: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: {
    width: '18%',
    backgroundColor: '#ffffff',
    borderRadius: 5,
    padding: 8,
    borderWidth: 1,
    borderColor: '#e8e8e8',
    alignItems: 'center',
    marginBottom: 4,
  },
  label: { fontSize: 6, color: '#999', marginBottom: 6, textAlign: 'center' },
  box: { width: 50, height: 50, backgroundColor: '#4A90D9', borderRadius: 3 },
  footer: { marginTop: 'auto', paddingTop: 12, borderTopWidth: 1, borderTopColor: '#e8e8e8' },
  footerText: { fontSize: 7, color: '#aaa' },
} as const;
