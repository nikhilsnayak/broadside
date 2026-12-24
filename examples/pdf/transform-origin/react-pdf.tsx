// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/transform-origin

import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';

import { metadata } from '../shared/metadata.ts';
import { origins } from './data.ts';
import { styles as values } from './styles.ts';

const styles = StyleSheet.create(values);

function Box({ origin }: { origin: string }) {
  return (
    <View style={styles.cell}>
      <Text style={styles.label}>{origin}</Text>
      <View style={[styles.box, { transformOrigin: origin }]} debug />
    </View>
  );
}

export function TransformOrigin() {
  return (
    <Document {...metadata}>
      <Page style={styles.page}>
        <Text style={styles.title}>Transform Origin</Text>
        <Text style={styles.subtitle}>
          All supported transformOrigin values — keywords, numbers, pairs, and units
        </Text>

        <View style={styles.grid}>
          {origins.map((origin) => (
            <Box key={origin} origin={origin} />
          ))}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Each box has its transformOrigin set to the value shown in its label
          </Text>
        </View>
      </Page>
    </Document>
  );
}
