import { Pdf } from '@broadside/pdf';
import * as Schema from 'effect/Schema';

import { images } from '../shared/images.ts';
import { metadata } from '../shared/metadata.ts';
import { amount, invoice, type Line, money, pageOf, subtotal, tax } from './data.ts';
import { styles } from './styles.ts';

const cells = (h: Pdf.H<never>, line: Line) => [
  h.text.style(styles.description).children(line.description),
  h.text.style(styles.number).children(String(line.quantity)),
  h.text.style(styles.number).children(money(line.cents)),
  h.text.style(styles.number).children(money(amount(line))),
];

export const Invoice = Pdf.component({
  name: 'Invoice',
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: {},
  view: (h) =>
    h.document.props({ ...metadata, title: `Invoice ${invoice.number}` }).children(
      h.page
        .props({ size: 'A4' })
        .style(styles.page)
        .children(
          h.view
            .style(styles.header)
            .children(
              h.view
                .style(styles.brand)
                .children(
                  h.image.props({ src: images.logo }).style(styles.logo),
                  h.text.style(styles.title).children('Invoice'),
                ),
              h.view
                .style(styles.meta)
                .children(
                  h.text(invoice.number),
                  h.text.style(styles.muted).children(`Issued ${invoice.issued}`),
                  h.text.style(styles.muted).children(`Due ${invoice.due}`),
                ),
            ),
          h.view
            .style(styles.parties)
            .children(
              h.view
                .style(styles.party)
                .children(
                  h.text.style(styles.label).children('From'),
                  ...invoice.from.map((line) => h.text(line)),
                ),
              h.view
                .style(styles.party)
                .children(
                  h.text.style(styles.label).children('Bill to'),
                  ...invoice.to.map((line) => h.text(line)),
                ),
            ),
          h.view
            .props({ fixed: true })
            .style({ ...styles.row, ...styles.head })
            .children(
              h.text.style(styles.description).children('Description'),
              h.text.style(styles.number).children('Qty'),
              h.text.style(styles.number).children('Rate'),
              h.text.style(styles.number).children('Amount'),
            ),
          ...invoice.lines.map((line) =>
            h.view
              .props({ wrap: false })
              .style(styles.row)
              .children(...cells(h, line)),
          ),
          h.view
            .props({ wrap: false })
            .style(styles.totals)
            .children(
              h.view.style(styles.total).children(h.text('Subtotal'), h.text(money(subtotal))),
              h.view
                .style(styles.total)
                .children(h.text(`Tax ${invoice.taxRate * 100}%`), h.text(money(tax))),
              h.view
                .style(styles.grand)
                .children(h.text('Total due'), h.text(money(subtotal + tax))),
            ),
          h.link
            .props({ src: `https://example.com/pay/${invoice.number}` })
            .style(styles.pay)
            .children('Pay this invoice online'),
          h.view
            .props({ fixed: true })
            .style(styles.footer)
            .children(
              h.text(`${invoice.from[0]} · ${invoice.number}`),
              h.text.props({
                render: (page) =>
                  page._tag === 'Final' ? pageOf(page.pageNumber, page.totalPages) : '',
              }),
            ),
        ),
    ),
});
