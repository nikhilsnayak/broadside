// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/knobs

import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';

import { metadata } from '../shared/metadata.ts';
import { styles as values } from './styles.ts';

const styles = StyleSheet.create(values);

function Slider({ value }: { value: number }) {
  return (
    <View style={styles.sliderRow}>
      <Text style={styles.valueLabel}>{`${value}%`}</Text>
      <View style={styles.track}>
        <View style={[styles.trackFill, { width: `${value}%` }]} />
        <View style={[styles.knob, { left: `${Math.max(0, value - 2)}%` }]}>
          <Text style={styles.knobLabel}>{value}</Text>
        </View>
      </View>
      <Text style={styles.endLabel}>100%</Text>
    </View>
  );
}

export function Knobs() {
  return (
    <Document {...metadata}>
      <Page size="A5" style={styles.page}>
        <Text style={styles.title}>Slider Knobs</Text>
        <Text style={styles.subtitle}>Absolute positioning and percentage-based layouts</Text>

        <Slider value={0} />
        <Slider value={10} />
        <Slider value={20} />
        <Slider value={30} />
        <Slider value={40} />
        <Slider value={50} />
        <Slider value={60} />
        <Slider value={70} />
        <Slider value={80} />
        <Slider value={90} />
        <Slider value={100} />

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Demonstrates percentage widths, absolute positioning, and border radius
          </Text>
        </View>
      </Page>
    </Document>
  );
}
