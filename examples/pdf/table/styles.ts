export const styles = {
  page: { padding: 40, fontSize: 10, fontFamily: 'Helvetica' },
  title: { fontSize: 18, marginBottom: 12 },
  header: {
    borderBottom: '1 solid #333333',
    fontFamily: 'Helvetica-Bold',
    paddingBottom: 4,
    backgroundColor: '#ffffff',
  },
  cell: { paddingVertical: 4, paddingHorizontal: 6 },
  stripe: { backgroundColor: '#f2f2f2' },
  plain: {},
  badge: { paddingHorizontal: 4, borderRadius: 3, fontSize: 8 },
  shipped: { backgroundColor: '#d9f2e0', color: '#1d6b35' },
  pending: { backgroundColor: '#fbe7c6', color: '#8a5300' },
} as const;
