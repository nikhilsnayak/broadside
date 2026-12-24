// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/jpg-orientation

import { Document, Image, Page, StyleSheet, Text, View } from '@react-pdf/renderer';

import { metadata } from '../shared/metadata.ts';
import { orientations } from './data.ts';
import { styles as values } from './styles.ts';

const styles = StyleSheet.create(values);

export function JpgOrientation() {
  return (
    <Document {...metadata}>
      <Page style={styles.page}>
        <Text style={styles.title}>JPEG Orientation</Text>
        <Text style={styles.subtitle}>
          All 8 EXIF orientation values rendered correctly by react-pdf
        </Text>

        <View style={styles.grid}>
          {orientations.map((o) => (
            <View key={o.label} style={styles.card}>
              <Text style={styles.label}>{o.label}</Text>
              <Text style={styles.desc}>{o.desc}</Text>
              <Image src={o.src} style={styles.image} />
            </View>
          ))}
        </View>
      </Page>
    </Document>
  );
}
