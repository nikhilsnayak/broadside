// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/object-fit

import { Document, Image, Page, StyleSheet, Text, View } from '@react-pdf/renderer';

import { images } from '../shared/images.ts';
import { metadata } from '../shared/metadata.ts';
import { styles as values } from './styles.ts';

const styles = StyleSheet.create(values);

export function ObjectFit() {
  return (
    <Document {...metadata}>
      <Page style={styles.page}>
        <Text style={styles.title}>Object Fit</Text>
        <Text style={styles.subtitle}>Demonstrating contain, cover, and none modes</Text>

        <View style={styles.row}>
          <View style={styles.card}>
            <Text style={styles.label}>Contain</Text>
            <View style={styles.imageContainer}>
              <Image src={images.landscape} style={[styles.image, { objectFit: 'contain' }]} />
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Cover</Text>
            <View style={styles.imageContainer}>
              <Image src={images.landscape} style={[styles.image, { objectFit: 'cover' }]} />
            </View>
          </View>
        </View>

        <View style={styles.cardFull}>
          <Text style={styles.label}>None</Text>
          <View style={styles.imageContainer}>
            <Image src={images.landscape} style={[styles.image, { objectFit: 'none' }]} />
          </View>
        </View>
      </Page>
    </Document>
  );
}
