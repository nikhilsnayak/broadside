// Ported from react-pdf's apps/examples/src/examples/min-presence-ahead, MIT License, Copyright (c) 2017-present Diego Muracciole.
import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';

import { metadata } from '../shared/metadata.ts';
import { palette } from './data.ts';
import { styles as values } from './styles.ts';

const styles = StyleSheet.create(values);

export function MinPresenceAhead() {
  return (
    <Document {...metadata}>
      <Page style={styles.page}>
        {palette.map((color, i) => {
          const minPresenceAhead = i === 8 ? 82 : 0;

          return (
            <View
              key={color}
              wrap={false}
              minPresenceAhead={i === 8 ? 90 : 0}
              style={[styles.block, { backgroundColor: color }]}
            >
              <Text>{`Index: ${i}`}</Text>
              <Text>{`MinPresenceAhead: ${minPresenceAhead}`}</Text>
            </View>
          );
        })}
      </Page>
    </Document>
  );
}
