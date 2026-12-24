// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/soft-hyphens

import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';

import { metadata } from '../shared/metadata.ts';
import { dutchWord, finnishWord, germanWord, widths } from './data.ts';
import { styles as values } from './styles.ts';

const styles = StyleSheet.create(values);

export function SoftHyphens() {
  return (
    <Document {...metadata}>
      <Page style={styles.page}>
        <Text style={styles.title}>Soft Hyphens</Text>
        <Text style={styles.subtitle}>
          Demonstrating automatic word breaking with the Unicode soft hyphen character (U+00AD) at
          various container widths
        </Text>

        <View style={styles.card}>
          <Text style={styles.label}>Full Width — Dutch compound word</Text>
          <Text style={styles.text}>{dutchWord}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Full Width — German compound word</Text>
          <Text style={styles.text}>{germanWord}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Full Width — Finnish compound word</Text>
          <Text style={styles.text}>{finnishWord}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Constrained widths — Same word at 80pt, 120pt, and 180pt</Text>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 4 }}>
            {widths.map((w) => (
              <View key={w} style={[styles.constrainedBox, { width: w }]}>
                <Text style={{ fontSize: 7, color: '#aaa', marginBottom: 4 }}>{w}pt</Text>
                <Text style={styles.textSmall}>{dutchWord}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>
            Constrained widths — German word at 80pt, 120pt, and 180pt
          </Text>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 4 }}>
            {widths.map((w) => (
              <View key={w} style={[styles.constrainedBox, { width: w }]}>
                <Text style={{ fontSize: 7, color: '#aaa', marginBottom: 4 }}>{w}pt</Text>
                <Text style={styles.textSmall}>{germanWord}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.row}>
          <View style={styles.rowCard}>
            <Text style={styles.label}>Narrow (80pt)</Text>
            <View style={[styles.constrainedBox, { width: 80 }]}>
              <Text style={styles.textSmall}>{finnishWord}</Text>
            </View>
          </View>
          <View style={styles.rowCard}>
            <Text style={styles.label}>Medium (120pt)</Text>
            <View style={[styles.constrainedBox, { width: 120 }]}>
              <Text style={styles.textSmall}>{finnishWord}</Text>
            </View>
          </View>
          <View style={styles.rowCard}>
            <Text style={styles.label}>Wide (180pt)</Text>
            <View style={[styles.constrainedBox, { width: 180 }]}>
              <Text style={styles.textSmall}>{finnishWord}</Text>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}
