import { Document, Page, Text, View } from '@react-pdf/renderer';
import type { ReactNode } from 'react';

import { metadata } from '../shared/metadata.ts';
import { styles } from './styles.ts';

function letters(index: number) {
  return `${String.fromCharCode(97 + index)})`;
}

function List({
  items,
  marker = () => '•',
}: {
  items: ReadonlyArray<ReactNode>;
  marker?: (index: number) => string;
}) {
  return (
    <View>
      {items.map((item, index) => (
        <View key={index} wrap={typeof item !== 'string'} style={{ flexDirection: 'row' }}>
          <Text style={{ width: 14 }}>{marker(index)}</Text>
          {typeof item === 'string' ? (
            <Text style={{ flex: 1 }}>{item}</Text>
          ) : (
            <View style={{ flex: 1 }}>{item}</View>
          )}
        </View>
      ))}
    </View>
  );
}

export function ListExample() {
  return (
    <Document {...metadata}>
      <Page size="A5" style={styles.page}>
        <Text style={styles.title}>Launch checklist</Text>
        <Text style={styles.heading}>Before</Text>
        <List
          items={[
            'Freeze the release branch and tag the candidate build.',
            'Run the migration on a copy of production and compare row counts before and after, table by table.',
            <Text>
              <Text style={styles.bold}>Tell support</Text> what changes.
            </Text>,
          ]}
        />
        <Text style={styles.heading}>On the day</Text>
        <List
          marker={(index) => `${index + 1}.`}
          items={[
            'Deploy behind the flag.',
            <View>
              <Text>Turn the flag on for:</Text>
              <List
                marker={letters}
                items={['staff accounts', 'one percent of users', 'everyone']}
              />
            </View>,
            'Watch the error rate for an hour.',
          ]}
        />
      </Page>
    </Document>
  );
}
