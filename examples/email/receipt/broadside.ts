import { Email, EmailHead } from '@broadside/email';
import {
  Body,
  Column,
  Container,
  Heading,
  Hr,
  Img,
  Row,
  Section,
  Text,
} from '@broadside/email/kit';
import * as Schema from 'effect/Schema';

import { price, total } from '../shared/data.ts';
import { Footer } from '../shared/footer/broadside.ts';
import { ReceiptProps } from '../shared/schemas.ts';
import { receipt, styles } from '../shared/styles.ts';

export const Receipt = Email.component({
  name: 'Receipt',
  props: ReceiptProps,
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: {},
  head: ({ props }) => [EmailHead.preview(`Your Acme receipt for order ${props.order}`)],
  view: (h) =>
    Body(h)
      .style(styles.body)
      .children(
        Container(h)
          .style(styles.container)
          .children(
            Heading(h).style(styles.heading).children('Thanks for your order'),
            Section(h).children(
              Row(h).children(
                Column(h).children(
                  Text(h).style(receipt.label).children('Order'),
                  Text(h).style(receipt.value).children(h.props.order),
                ),
                Column(h).children(
                  Text(h).style(receipt.label).children('Date'),
                  Text(h).style(receipt.value).children(h.props.date),
                ),
              ),
            ),
            Section(h)
              .style({ marginTop: '24px' })
              .children(
                ...h.props.items.map((item) =>
                  Row(h)
                    .style(receipt.item)
                    .children(
                      Column(h)
                        .style({ width: '64px' })
                        .children(
                          Img(h)
                            .attr('src', item.image)
                            .attr('width', '48')
                            .attr('height', '48')
                            .attr('alt', item.name)
                            .style(receipt.thumb),
                        ),
                      Column(h).children(
                        Text(h).style(receipt.name).children(item.name),
                        Text(h).style(receipt.detail).children(item.detail),
                      ),
                      Column(h).children(Text(h).style(receipt.price).children(price(item.cents))),
                    ),
                ),
              ),
            Hr(h).style(styles.hr),
            Text(h)
              .style(receipt.total)
              .children(`Total ${total(h.props.items)}`),
            Footer(h, { props: { reason: 'You get this because you ordered from Acme.' } }),
          ),
      ),
});
