// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/ellipsis

import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';

import { metadata } from '../shared/metadata.ts';
import { longText, sampleText } from './data.ts';
import { styles as values } from './styles.ts';

const styles = StyleSheet.create(values);

export function Ellipsis() {
  return (
    <Document {...metadata}>
      <Page style={styles.page}>
        <Text style={styles.title}>Text Ellipsis</Text>
        <Text style={styles.subtitle}>
          Demonstrating text truncation behavior at various widths and line limits
        </Text>

        <Text style={styles.sectionTitle}>Single Line at Different Widths</Text>

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <View style={styles.card}>
              <Text style={styles.label}>Width: 70pt</Text>
              <View style={{ width: 70 }}>
                <Text style={styles.ellipsisText}>{sampleText}</Text>
              </View>
            </View>
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.card}>
              <Text style={styles.label}>Width: 120pt</Text>
              <View style={{ width: 120 }}>
                <Text style={styles.ellipsisText}>{sampleText}</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <View style={styles.card}>
              <Text style={styles.label}>Width: 200pt</Text>
              <View style={{ width: 200 }}>
                <Text style={styles.ellipsisText}>{sampleText}</Text>
              </View>
            </View>
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.card}>
              <Text style={styles.label}>Full Width</Text>
              <Text style={styles.ellipsisText}>{sampleText}</Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Multi-Line Truncation</Text>

        <View style={styles.card}>
          <Text style={styles.label}>Max Lines: 2</Text>
          <Text style={[styles.ellipsisText, { maxLines: 2 }]}>{longText}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Max Lines: 3</Text>
          <Text style={[styles.ellipsisText, { maxLines: 3 }]}>{longText}</Text>
        </View>

        <Text style={styles.sectionTitle}>Comparison: No Truncation</Text>

        <View style={styles.card}>
          <Text style={styles.label}>Full Text (no ellipsis)</Text>
          <Text style={{ fontSize: 11, color: '#333333' }}>{longText}</Text>
        </View>
      </Page>
    </Document>
  );
}
