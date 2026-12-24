// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/image-background

export const styles = {
  page: {
    padding: 40,
    backgroundColor: '#fafafa',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1a1a1a',
  },
  subtitle: {
    fontSize: 9,
    color: '#888',
    marginBottom: 20,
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
    color: '#999',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  halfCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 5,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e8e8e8',
  },
  hero: {
    width: '100%',
    height: 200,
    borderRadius: 3,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroOverlay: {
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    paddingVertical: 16,
    paddingHorizontal: 32,
    alignItems: 'center',
  },
  heroTitle: {
    fontSize: 24,
    color: 'white',
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  heroSubtitle: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 6,
  },
  cardImage: {
    width: '100%',
    height: 140,
    borderRadius: 3,
    justifyContent: 'flex-end',
  },
  cardOverlay: {
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    padding: 8,
  },
  cardTitle: {
    fontSize: 12,
    color: 'white',
    fontWeight: 'bold',
  },
  cardDescription: {
    fontSize: 8,
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 2,
  },
  banner: {
    width: '100%',
    height: 100,
    borderRadius: 3,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  bannerOverlay: {
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    padding: 12,
    borderRadius: 3,
  },
  bannerTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#333',
  },
  bannerText: {
    fontSize: 9,
    color: '#555',
    marginTop: 3,
    lineHeight: 1.5,
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#e8e8e8',
  },
  footerText: {
    fontSize: 7,
    color: '#aaa',
  },
} as const;
