// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/image-background

import { Document, ImageBackground, Page, StyleSheet, Text, View } from '@react-pdf/renderer';

import { images } from '../shared/images.ts';
import { metadata } from '../shared/metadata.ts';
import { styles as values } from './styles.ts';

const styles = StyleSheet.create(values);

export function ImageBackgroundExample() {
  return (
    <Document {...metadata}>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Image Background</Text>
        <Text style={styles.subtitle}>
          Renders an image behind its children using the ImageBackground component
        </Text>

        <View style={styles.card}>
          <Text style={styles.label}>Hero Section (Dark Overlay)</Text>
          <ImageBackground src={images.landscape} style={styles.hero}>
            <View style={styles.heroOverlay}>
              <Text style={styles.heroTitle}>ImageBackground</Text>
              <Text style={styles.heroSubtitle}>Text layered over a background image</Text>
            </View>
          </ImageBackground>
        </View>

        <View style={styles.row}>
          <View style={styles.halfCard}>
            <Text style={styles.label}>Card with Image</Text>
            <ImageBackground src={images.landscape} style={styles.cardImage}>
              <View style={styles.cardOverlay}>
                <Text style={styles.cardTitle}>Forest</Text>
                <Text style={styles.cardDescription}>Content over the background</Text>
              </View>
            </ImageBackground>
          </View>

          <View style={styles.halfCard}>
            <Text style={styles.label}>Different Source</Text>
            <ImageBackground src={images.dusk} style={styles.cardImage}>
              <View style={styles.cardOverlay}>
                <Text style={styles.cardTitle}>River</Text>
                <Text style={styles.cardDescription}>Each card uses a different image</Text>
              </View>
            </ImageBackground>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Banner (Light Overlay)</Text>
          <ImageBackground src={images.dusk} style={styles.banner}>
            <View style={styles.bannerOverlay}>
              <Text style={styles.bannerTitle}>Light overlay pattern</Text>
              <Text style={styles.bannerText}>
                A semi-transparent white overlay keeps text readable over busy backgrounds. Combine
                ImageBackground with any layout.
              </Text>
            </View>
          </ImageBackground>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            ImageBackground accepts the same props as Image plus children
          </Text>
        </View>
      </Page>
    </Document>
  );
}
