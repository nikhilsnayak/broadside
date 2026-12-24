// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/multiline-text

import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';

import { metadata } from '../shared/metadata.ts';
import { styles as values } from './styles.ts';

const styles = StyleSheet.create(values);

export function MultilineText() {
  return (
    <Document {...metadata}>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Multiline Text</Text>
        <Text style={styles.subtitle}>Demonstrating inline styling and text wrapping behavior</Text>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>Single Line with Highlight</Text>
          <Text style={styles.bodyText}>
            {'Single line text with '}
            <Text style={styles.highlightBlue}>inline text highlighted</Text>
            {' followed by normal text'}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>Multi-Line with Highlight</Text>
          <Text style={styles.bodyText}>
            {'This is a longer paragraph with '}
            <Text style={styles.highlightBlue}>inline highlighted text that wraps</Text>
            {
              ' across multiple lines to demonstrate how highlighting behaves when text flows naturally within a paragraph'
            }
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>Multiple Highlight Colors</Text>
          <Text style={styles.bodyText}>
            {'You can combine '}
            <Text style={styles.highlightBlue}>blue highlights</Text>
            {' with '}
            <Text style={styles.highlightGreen}>green highlights</Text>
            {' and '}
            <Text style={styles.highlightAmber}>amber highlights</Text>
            {' in a single paragraph'}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>Mixed Inline Styles</Text>
          <Text style={styles.bodyText}>
            {'Inline styles can be freely combined: '}
            <Text style={[styles.highlightBlue, styles.bold]}>bold highlight</Text>
            {', '}
            <Text style={[styles.highlightPink, styles.italic]}>italic highlight</Text>
            {', and '}
            <Text style={[styles.highlightGreen, styles.bold, styles.italic]}>
              bold italic highlight
            </Text>
            {' all work together seamlessly'}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>Nested Inline Elements</Text>
          <Text style={styles.bodyText}>
            {'Text can contain '}
            <Text style={styles.bold}>
              {'bold sections with '}
              <Text style={styles.highlightAmber}>nested highlights</Text>
              {' inside'}
            </Text>
            {' and continue with regular text afterward'}
          </Text>
        </View>
      </Page>
    </Document>
  );
}
