// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/multiline-text

export const styles = {
  page: {
    backgroundColor: '#fafafa',
    padding: 40,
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
  cardLabel: {
    fontSize: 8,
    color: '#999',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  bodyText: {
    fontSize: 11,
    color: '#333',
    lineHeight: 1.6,
  },
  highlightBlue: {
    backgroundColor: '#E8EAF6',
    color: '#3949AB',
  },
  highlightGreen: {
    backgroundColor: '#E8F5E9',
    color: '#2E7D32',
  },
  highlightAmber: {
    backgroundColor: '#FFF8E1',
    color: '#F57F17',
  },
  highlightPink: {
    backgroundColor: '#FCE4EC',
    color: '#C62828',
  },
  bold: {
    fontWeight: 'bold',
  },
  italic: {
    fontStyle: 'italic',
  },
} as const;
