// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/go-to

export const styles = {
  page: { backgroundColor: '#fafafa', padding: 40 },
  title: { fontSize: 18, fontWeight: 'bold', color: '#1a1a1a', marginBottom: 6 },
  subtitle: { fontSize: 9, color: '#888', marginBottom: 24 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 5,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e8e8e8',
    marginBottom: 16,
  },
  cardTitle: { fontSize: 11, fontWeight: 'bold', color: '#1a1a1a', marginBottom: 6 },
  cardText: { fontSize: 9, color: '#666', lineHeight: 1.5, marginBottom: 10 },
  linkWrapper: { flexDirection: 'row', alignItems: 'center' },
  link: { fontSize: 10, color: '#2563eb', textDecoration: 'none' },
  linkArrow: { fontSize: 10, color: '#2563eb', marginLeft: 4 },
  divider: { height: 1, backgroundColor: '#e8e8e8', marginVertical: 20 },
  footer: { fontSize: 8, color: '#aaa', textAlign: 'center', marginTop: 'auto' },
  destinationBanner: {
    backgroundColor: '#2563eb',
    borderRadius: 5,
    padding: 12,
    marginBottom: 16,
    alignItems: 'center',
  },
  destinationBannerText: { fontSize: 10, color: '#ffffff', fontWeight: 'bold' },
  imageCard: {
    backgroundColor: '#ffffff',
    borderRadius: 5,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e8e8e8',
    alignItems: 'center',
  },
  imageLabel: { fontSize: 9, color: '#888', marginBottom: 10 },
  image: { width: 120, height: 120, marginBottom: 10 },
  imageCaption: { fontSize: 8, color: '#aaa' },
  headerStripe: { height: 4, backgroundColor: '#2563eb', borderRadius: 2, marginBottom: 20 },
} as const;
