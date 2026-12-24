// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/link

import { Document, Link, Page, StyleSheet, Text, View } from '@react-pdf/renderer';

import { metadata } from '../shared/metadata.ts';
import { styles as values } from './styles.ts';

const styles = StyleSheet.create(values);

export function LinkExample() {
  return (
    <Document {...metadata}>
      <Page style={styles.page}>
        <Text style={styles.title}>Link Examples</Text>
        <Text style={styles.subtitle}>
          Demonstrating the various ways links can be used in react-pdf documents
        </Text>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>Basic Text Link</Text>
          <Link src="https://example.com/basic" style={styles.linkText}>
            Visit Example
          </Link>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>Styled Inline Text Link</Text>
          <Link src="https://example.com/inline" style={styles.linkText}>
            A link with <Text style={styles.highlight}>highlighted</Text> inline text
          </Link>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>Nested Text Link</Text>
          <Link src="https://example.com/nested" style={styles.linkText}>
            <Text>
              Wrapped text with <Text style={styles.highlight}>highlighted</Text> nested content
            </Text>
          </Link>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>View as Link</Text>
          <Link src="https://example.com/view">
            <View style={styles.viewLink}>
              <Text style={styles.viewLinkIcon}>Go</Text>
            </View>
          </Link>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>View Link with Uniform hitSlop</Text>
          <Link src="https://example.com/hit-slop" hitSlop={20}>
            <View style={styles.hitSlopView}>
              <Text style={styles.hitSlopIcon}>Tap</Text>
            </View>
          </Link>
          <Text style={styles.hitSlopNote}>
            hitSlop: 20px on all sides expands the tappable area
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>Text Link with Directional hitSlop</Text>
          <Link
            src="https://example.com/directional-hit-slop"
            hitSlop={{ top: 10, bottom: 10 }}
            style={styles.linkText}
          >
            Link with vertical hitSlop
          </Link>
          <Text style={styles.hitSlopNote}>
            hitSlop: 10px top and bottom for a taller tap target
          </Text>
        </View>
      </Page>
    </Document>
  );
}
