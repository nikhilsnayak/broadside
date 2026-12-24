import { Document, Font, Page, StyleSheet, Text } from '@react-pdf/renderer';

import { fonts } from '../shared/fonts.ts';
import { metadata } from '../shared/metadata.ts';
import { styles as values } from './styles.ts';

for (const [family, { normal }] of Object.entries(fonts)) {
  for (const [weight, src] of Object.entries(normal)) {
    Font.register({ family, src, fontWeight: Number(weight) });
  }
}

const styles = StyleSheet.create({
  ...values,
  total: { ...values.total, fontFamily: [...values.total.fontFamily] },
});

export function FontsExample() {
  return (
    <Document {...metadata}>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Zażółć gęślą jaźń</Text>
        <Text style={styles.paragraph}>
          A font file draws what the standard fonts can’t: Łódź, Kraków and Plzeň, with its own
          kerning, in AVATAR and To, and its own ligatures, in office and affine. Long paragraphs
          wrap and hyphenate as they do in the standard fonts.
        </Text>
        <Text style={styles.hindi}>नमस्ते दुनिया</Text>
        <Text style={styles.total}>Total: ₹1,23,456.00</Text>
      </Page>
    </Document>
  );
}
