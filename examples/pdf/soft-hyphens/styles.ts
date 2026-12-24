// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/soft-hyphens

export const styles = {
  page: { padding: 40, backgroundColor: '#fafafa' },
  title: { fontFamily: 'Helvetica', fontSize: 18, fontWeight: 'bold', color: '#1a1a1a' },
  subtitle: { fontSize: 9, color: '#888', marginBottom: 20 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 5,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e8e8e8',
    marginBottom: 8,
  },
  label: {
    fontSize: 8,
    color: '#999',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  row: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  rowCard: {
    backgroundColor: '#ffffff',
    borderRadius: 5,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e8e8e8',
    flex: 1,
  },
  text: { fontFamily: 'Helvetica', fontSize: 14, color: '#1a1a1a' },
  textSmall: { fontFamily: 'Helvetica', fontSize: 11, color: '#1a1a1a' },
  constrainedBox: { backgroundColor: '#f5f5f5', borderRadius: 3, padding: 8 },
} as const;
