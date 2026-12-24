import { Document, Image, Link, Page, StyleSheet, Text, View } from '@react-pdf/renderer';

import { images } from '../shared/images.ts';
import { metadata } from '../shared/metadata.ts';
import { amount, invoice, type Line, money, pageOf, subtotal, tax } from './data.ts';
import { styles as values } from './styles.ts';

const styles = StyleSheet.create(values);

function Row({ line }: { readonly line: Line }) {
  return (
    <View wrap={false} style={styles.row}>
      <Text style={styles.description}>{line.description}</Text>
      <Text style={styles.number}>{String(line.quantity)}</Text>
      <Text style={styles.number}>{money(line.cents)}</Text>
      <Text style={styles.number}>{money(amount(line))}</Text>
    </View>
  );
}

export function Invoice() {
  return (
    <Document {...metadata} title={`Invoice ${invoice.number}`}>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.brand}>
            <Image src={images.logo} style={styles.logo} />
            <Text style={styles.title}>Invoice</Text>
          </View>
          <View style={styles.meta}>
            <Text>{invoice.number}</Text>
            <Text style={styles.muted}>{`Issued ${invoice.issued}`}</Text>
            <Text style={styles.muted}>{`Due ${invoice.due}`}</Text>
          </View>
        </View>
        <View style={styles.parties}>
          <View style={styles.party}>
            <Text style={styles.label}>From</Text>
            {invoice.from.map((line) => (
              <Text key={line}>{line}</Text>
            ))}
          </View>
          <View style={styles.party}>
            <Text style={styles.label}>Bill to</Text>
            {invoice.to.map((line) => (
              <Text key={line}>{line}</Text>
            ))}
          </View>
        </View>
        <View fixed style={[styles.row, styles.head]}>
          <Text style={styles.description}>Description</Text>
          <Text style={styles.number}>Qty</Text>
          <Text style={styles.number}>Rate</Text>
          <Text style={styles.number}>Amount</Text>
        </View>
        {invoice.lines.map((line, index) => (
          <Row key={index} line={line} />
        ))}
        <View wrap={false} style={styles.totals}>
          <View style={styles.total}>
            <Text>Subtotal</Text>
            <Text>{money(subtotal)}</Text>
          </View>
          <View style={styles.total}>
            <Text>{`Tax ${invoice.taxRate * 100}%`}</Text>
            <Text>{money(tax)}</Text>
          </View>
          <View style={styles.grand}>
            <Text>Total due</Text>
            <Text>{money(subtotal + tax)}</Text>
          </View>
        </View>
        <Link src={`https://example.com/pay/${invoice.number}`} style={styles.pay}>
          Pay this invoice online
        </Link>
        <View fixed style={styles.footer}>
          <Text>{`${invoice.from[0]} · ${invoice.number}`}</Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              totalPages === undefined ? '' : pageOf(pageNumber, totalPages)
            }
          />
        </View>
      </Page>
    </Document>
  );
}
