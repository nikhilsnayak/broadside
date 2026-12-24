// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/knobs

export const styles = {
  page: { padding: 40, backgroundColor: '#fafafa' },
  title: { fontSize: 18, fontWeight: 'bold', color: '#1a1a1a' },
  subtitle: { fontSize: 9, color: '#888', marginBottom: 24 },
  sliderRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  valueLabel: { fontSize: 8, color: '#999', width: 30, textAlign: 'right', marginRight: 10 },
  track: { flex: 1, height: 6, backgroundColor: '#e8e8e8', borderRadius: 3 },
  trackFill: { height: '100%', backgroundColor: '#4A90D9', borderRadius: 3 },
  knob: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: '#4A90D9',
    position: 'absolute',
    top: -6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  knobLabel: { fontSize: 6, color: '#4A90D9', fontWeight: 'bold' },
  endLabel: { fontSize: 8, color: '#999', width: 30, marginLeft: 10 },
  footer: { marginTop: 'auto', paddingTop: 12, borderTopWidth: 1, borderTopColor: '#e8e8e8' },
  footerText: { fontSize: 7, color: '#aaa' },
} as const;
