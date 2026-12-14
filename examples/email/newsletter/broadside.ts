import { Email, EmailHead } from '@broadside/email';
import {
  Body,
  Column,
  Container,
  Heading,
  Hr,
  Img,
  Link,
  Row,
  Section,
  Text,
} from '@broadside/email/kit';
import * as Schema from 'effect/Schema';

import { pairs } from '../shared/data.ts';
import { Footer } from '../shared/footer/broadside.ts';
import { NewsletterProps } from '../shared/schemas.ts';
import { newsletter, styles } from '../shared/styles.ts';

export const Newsletter = Email.component({
  name: 'Newsletter',
  props: NewsletterProps,
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: {},
  head: ({ props }) => [
    EmailHead.lang('en-GB'),
    EmailHead.preview(`What's new at Acme in ${props.month}`),
  ],
  view: (h) =>
    Body(h)
      .style(styles.body)
      .children(
        Container(h)
          .style(styles.container)
          .children(
            Img(h)
              .attr('src', 'https://example.com/news/hero.png')
              .attr('width', '520')
              .attr('height', '200')
              .attr('alt', 'Acme product news')
              .style(newsletter.image),
            Heading(h).style(styles.heading).children(`What's new in ${h.props.month}`),
            Text(h)
              .style(styles.text)
              .children(`The ${h.props.articles.length} biggest changes from the last month.`),
            ...pairs(h.props.articles).map((pair) =>
              Section(h)
                .style({ marginTop: '16px' })
                .children(
                  Row(h).children(
                    ...pair.map((article) =>
                      Column(h)
                        .style(newsletter.column)
                        .children(
                          Img(h)
                            .attr('src', article.image)
                            .attr('width', '244')
                            .attr('height', '120')
                            .attr('alt', article.title)
                            .style(newsletter.image),
                          Heading(h, { props: { as: 'h3' } })
                            .style(newsletter.title)
                            .children(article.title),
                          Text(h).style(newsletter.summary).children(article.summary),
                          Link(h)
                            .attr('href', article.href)
                            .style(styles.link)
                            .children('Read more'),
                        ),
                    ),
                  ),
                ),
            ),
            Hr(h).style(styles.hr),
            Heading(h, { props: { as: 'h2' } })
              .style(newsletter.subheading)
              .children('Coming next'),
            Text(h)
              .style(styles.text)
              .children('Scheduled deploys, and a redesigned settings page.'),
            Footer(h, { props: { reason: 'You get this because you have an Acme account.' } }),
          ),
      ),
});
