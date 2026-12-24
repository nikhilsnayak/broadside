// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/site/lib/examples/quick-start.ts

import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';

import { metadata } from '../shared/metadata.ts';
import { styles as values } from './styles.ts';

const styles = StyleSheet.create(values);

export function QuickStart() {
  return (
    <Document {...metadata}>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text>Field Notes</Text>
          <Text>Issue 01</Text>
        </View>
        <Text style={styles.title}>Documents, written with Effect</Text>
        <Text style={styles.paragraph}>
          Everything on this page is a component. A view lays things out with flexbox, text renders
          the copy, and styles stay close to the CSS you already write.
        </Text>
        <Text style={styles.paragraph}>
          Change any value above and render again. No template language, just Effect.
        </Text>
      </Page>
    </Document>
  );
}
