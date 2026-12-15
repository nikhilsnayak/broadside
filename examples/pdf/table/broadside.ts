import { Pdf } from '@broadside/pdf';
import { Table } from '@broadside/pdf/kit';
import * as Schema from 'effect/Schema';

import { metadata } from '../shared/metadata.ts';
import { money, orders } from './data.ts';
import { styles } from './styles.ts';

export const TableExample = Pdf.component({
  name: 'TableExample',
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: {},
  view: (h) =>
    h.document.props(metadata).children(
      h.page
        .props({ size: 'A5' })
        .style(styles.page)
        .children(
          h.text.style(styles.title).children('Orders'),
          Table(h, {
            props: {
              columns: [
                { header: 'Order', width: 60 },
                { header: 'Product' },
                { header: 'Qty', width: 36, align: 'right' },
                { header: 'Total', width: 64, align: 'right' },
                { header: 'Status', width: 64, align: 'center' },
              ],
              rows: orders.map((order) => [
                order.number,
                order.product,
                String(order.quantity),
                money(order.cents * order.quantity),
                h.text
                  .style({ ...styles.badge, ...(order.shipped ? styles.shipped : styles.pending) })
                  .children(order.shipped ? 'Shipped' : 'Pending'),
              ]),
              headerStyle: styles.header,
              rowStyle: (index) => (index % 2 === 1 ? styles.stripe : styles.plain),
              cellStyle: styles.cell,
            },
          }),
        ),
    ),
});
