// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/duplicated-images

import { Document, Image, Page, StyleSheet, Text, View } from '@react-pdf/renderer';

import { images } from '../shared/images.ts';
import { metadata } from '../shared/metadata.ts';
import { styles as values } from './styles.ts';

const styles = StyleSheet.create(values);

export function DuplicatedImages() {
  return (
    <Document {...metadata}>
      <Page style={styles.page}>
        <Text style={styles.title}>Duplicated Images</Text>
        <Text style={styles.subtitle}>
          The same image source rendered multiple times — react-pdf deduplicates the embedded data
          automatically
        </Text>

        <View style={styles.card}>
          <Text style={styles.label}>Full Width</Text>
          <Image style={styles.imageWide} src={images.portrait} />
        </View>

        <View style={styles.row}>
          <View style={styles.halfCard}>
            <Text style={styles.label}>Half Width (Left)</Text>
            <Image style={styles.imageNarrow} src={images.portrait} />
          </View>
          <View style={styles.halfCard}>
            <Text style={styles.label}>Half Width (Right)</Text>
            <Image style={styles.imageNarrow} src={images.portrait} />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Full Width (Repeated)</Text>
          <Image style={styles.imageWide} src={images.portrait} />
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>All four images reference the same source file</Text>
          <Text style={styles.footerText}>Embedded once in the PDF</Text>
        </View>
      </Page>
    </Document>
  );
}
