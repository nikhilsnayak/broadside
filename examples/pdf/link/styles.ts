// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/link

export const styles = {
  page: { backgroundColor: '#fafafa', padding: 40 },
  title: { fontSize: 18, fontWeight: 'bold', color: '#1a1a1a', marginBottom: 4 },
  subtitle: { fontSize: 9, color: '#888', marginBottom: 24 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 5,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e8e8e8',
    marginBottom: 12,
  },
  cardLabel: {
    fontSize: 8,
    color: '#999',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  linkText: { fontSize: 11, color: '#2563eb' },
  highlight: {
    backgroundColor: '#fef3c7',
    color: '#92400e',
    borderRadius: 2,
    paddingHorizontal: 3,
    paddingVertical: 1,
  },
  viewLink: {
    width: 40,
    height: 40,
    backgroundColor: '#e0e7ff',
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewLinkIcon: { fontSize: 16, color: '#4f46e5' },
  hitSlopView: {
    width: 40,
    height: 40,
    backgroundColor: '#dbeafe',
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hitSlopIcon: { fontSize: 16, color: '#2563eb' },
  hitSlopNote: { fontSize: 8, color: '#999', marginTop: 6 },
} as const;
