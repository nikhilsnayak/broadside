// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/page-wrap

export const styles = {
  titleBlock: {
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 24,
    fontFamily: 'Helvetica',
    textAlign: 'center',
    color: '#2c1810',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  hr: {
    borderBottomWidth: 1,
    borderBottomColor: '#8B4513',
    width: 60,
    marginVertical: 16,
    alignSelf: 'center',
  },
  author: {
    fontSize: 13,
    textAlign: 'center',
    color: '#8B4513',
    fontFamily: 'Times-Roman',
    fontStyle: 'italic',
  },
  body: {
    paddingTop: 50,
    paddingBottom: 90,
    paddingHorizontal: 65,
  },
  header: {
    fontSize: 8,
    textAlign: 'center',
    color: '#999',
    letterSpacing: 3,
    textTransform: 'uppercase',
    marginBottom: 24,
  },
  chapterHeading: {
    alignItems: 'center',
    marginBottom: 20,
    paddingTop: 20,
  },
  chapterNumber: {
    fontSize: 36,
    fontFamily: 'Helvetica',
    color: '#8B4513',
    marginBottom: 8,
  },
  chapterRule: {
    borderBottomWidth: 0.5,
    borderBottomColor: '#8B4513',
    width: 40,
    marginVertical: 8,
  },
  chapterTitle: {
    fontSize: 14,
    fontFamily: 'Times-Roman',
    fontStyle: 'italic',
    textAlign: 'center',
    color: '#555',
    maxWidth: 320,
    lineHeight: 1.6,
  },
  text: {
    marginBottom: 10,
    fontSize: 11,
    textAlign: 'justify',
    fontFamily: 'Times-Roman',
    lineHeight: 1.7,
    color: '#333',
  },
  chapterImage: {
    marginVertical: 16,
    marginHorizontal: 60,
  },
  pageNumber: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    fontSize: 9,
    textAlign: 'center',
    color: '#999',
  },
} as const;
