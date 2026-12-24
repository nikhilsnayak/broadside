// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/ellipsis

export const styles = {
  page: { padding: 40, backgroundColor: '#fafafa', fontFamily: 'Helvetica' },
  title: { fontSize: 18, fontWeight: 700, color: '#1a1a1a', marginBottom: 4 },
  subtitle: { fontSize: 9, color: '#888888', marginBottom: 20 },
  sectionTitle: {
    fontSize: 11,
    color: '#1a1a1a',
    fontWeight: 700,
    marginBottom: 10,
    marginTop: 12,
  },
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
    color: '#999999',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  ellipsisText: { fontSize: 11, color: '#333333', maxLines: 1, textOverflow: 'ellipsis' },
  row: { flexDirection: 'row', gap: 8, marginBottom: 8 },
} as const;
