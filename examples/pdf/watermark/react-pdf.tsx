import { Document, Page, Text, View } from '@react-pdf/renderer';

import { metadata } from '../shared/metadata.ts';
import { paragraphs } from './data.ts';
import { styles } from './styles.ts';

const watermark = {
  position: 'absolute',
  top: 0,
  left: 0,
  width: '100vw',
  height: '100vh',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: 72,
  color: '#888888',
  opacity: 0.2,
} as const;

export function WatermarkExample() {
  return (
    <Document {...metadata}>
      <Page size="A5" style={styles.page}>
        <View fixed style={{ ...watermark, ...styles.draft }}>
          <Text style={{ transform: 'rotate(-45deg)' }}>DRAFT</Text>
        </View>
        <Text style={styles.title}>Services agreement</Text>
        {paragraphs.map((paragraph) => (
          <Text key={paragraph} style={styles.paragraph}>
            {paragraph}
          </Text>
        ))}
      </Page>
    </Document>
  );
}
