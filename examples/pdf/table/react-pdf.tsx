import { Document, Page, Text, View } from '@react-pdf/renderer';
import type { ReactNode } from 'react';

import { metadata } from '../shared/metadata.ts';
import { money, orders } from './data.ts';
import { styles } from './styles.ts';

type Align = 'left' | 'center' | 'right';

const columns: ReadonlyArray<{ header: string; width?: number; align?: Align }> = [
  { header: 'Order', width: 60 },
  { header: 'Product' },
  { header: 'Qty', width: 36, align: 'right' },
  { header: 'Total', width: 64, align: 'right' },
  { header: 'Status', width: 64, align: 'center' },
];

const items = { center: 'center', right: 'flex-end' } as const;

function Cell({ column, children }: { column: (typeof columns)[number]; children: ReactNode }) {
  return (
    <View
      style={{
        ...(column.width === undefined ? { flex: 1 } : { width: column.width }),
        ...(column.align === undefined ? {} : { textAlign: column.align }),
        ...(typeof children === 'string' || column.align === undefined || column.align === 'left'
          ? {}
          : { alignItems: items[column.align] }),
        ...styles.cell,
      }}
    >
      {typeof children === 'string' ? <Text>{children}</Text> : children}
    </View>
  );
}

export function TableExample() {
  return (
    <Document {...metadata}>
      <Page size="A5" style={styles.page}>
        <Text style={styles.title}>Orders</Text>
        <View>
          <View fixed style={{ flexDirection: 'row', ...styles.header }}>
            {columns.map((column) => (
              <Cell key={column.header} column={column}>
                {column.header}
              </Cell>
            ))}
          </View>
          {orders.map((order, index) => {
            const cells: ReadonlyArray<ReactNode> = [
              order.number,
              order.product,
              String(order.quantity),
              money(order.cents * order.quantity),
              <Text
                style={{ ...styles.badge, ...(order.shipped ? styles.shipped : styles.pending) }}
              >
                {order.shipped ? 'Shipped' : 'Pending'}
              </Text>,
            ];
            return (
              <View
                key={order.number}
                wrap={false}
                style={{
                  flexDirection: 'row',
                  ...(index % 2 === 1 ? styles.stripe : styles.plain),
                }}
              >
                {columns.map((column, at) => (
                  <Cell key={column.header} column={column}>
                    {cells[at]}
                  </Cell>
                ))}
              </View>
            );
          })}
        </View>
      </Page>
    </Document>
  );
}
