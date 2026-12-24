// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/jpg-orientation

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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  card: {
    width: '24%',
    backgroundColor: '#ffffff',
    borderRadius: 5,
    padding: 8,
    borderWidth: 1,
    borderColor: '#e8e8e8',
  },
  label: {
    fontSize: 8,
    color: '#999',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  desc: {
    fontSize: 7,
    color: '#bbb',
    marginBottom: 6,
  },
  image: {
    width: '100%',
    borderRadius: 3,
  },
} as const;
