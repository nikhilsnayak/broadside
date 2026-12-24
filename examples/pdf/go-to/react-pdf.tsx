// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/go-to

import { Document, Image, Link, Page, StyleSheet, Text, View } from '@react-pdf/renderer';

import { images } from '../shared/images.ts';
import { metadata } from '../shared/metadata.ts';
import { styles as values } from './styles.ts';

const styles = StyleSheet.create(values);

export function GoTo() {
  return (
    <Document {...metadata}>
      <Page size="A4" style={styles.page}>
        <View style={styles.headerStripe} />

        <Text style={styles.title}>Internal Navigation</Text>
        <Text style={styles.subtitle}>
          This example demonstrates how to create internal links that navigate between pages within
          a PDF document.
        </Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>How It Works</Text>
          <Text style={styles.cardText}>
            Use the Link component with an anchor reference (e.g. #myDest) to point to any element
            with a matching id attribute. Clicking the link scrolls the viewer directly to that
            destination.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Try It Out</Text>
          <Text style={styles.cardText}>
            Click the link below to jump to the Acme logo on the next page.
          </Text>
          <View style={styles.linkWrapper}>
            <Link href="#myDest" style={styles.link}>
              Jump to image
            </Link>
            <Text style={styles.linkArrow}>{'->'}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <Text style={styles.footer}>Page 1 of 2</Text>
      </Page>

      <Page size="A4" style={styles.page}>
        <View style={styles.headerStripe} />

        <Text style={styles.title}>Destination</Text>
        <Text style={styles.subtitle}>
          You have arrived at the link destination. The image below is the anchored target.
        </Text>

        <View style={styles.destinationBanner}>
          <Text style={styles.destinationBannerText}>Link Destination Reached</Text>
        </View>

        <View style={styles.imageCard}>
          <Text style={styles.imageLabel}>Acme logo</Text>
          <Image id="myDest" src={images.logo} style={styles.image} />
          <Text style={styles.imageCaption}>
            This element has id=&quot;myDest&quot; matching the link on page 1
          </Text>
        </View>

        <View style={styles.divider} />

        <Text style={styles.footer}>Page 2 of 2</Text>
      </Page>
    </Document>
  );
}
