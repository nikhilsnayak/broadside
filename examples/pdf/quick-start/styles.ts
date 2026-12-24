// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/site/lib/examples/quick-start.ts

export const styles = {
  page: { padding: 48, fontSize: 11, lineHeight: 1.6, color: '#3f3f46' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#e4e4e7',
    paddingBottom: 12,
  },
  title: {
    fontSize: 26,
    color: '#18181b',
    marginTop: 40,
    paddingBottom: 16,
    borderBottomWidth: 3,
    borderBottomColor: '#e0301e',
  },
  paragraph: { marginTop: 20 },
} as const;
