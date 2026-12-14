import { Email, EmailHead } from '@broadside/email';
import { Body, Button, Container, Heading, Img, Link, Section, Text } from '@broadside/email/kit';
import * as Schema from 'effect/Schema';

import { Footer } from '../shared/footer/broadside.ts';
import { WelcomeProps } from '../shared/schemas.ts';
import { styles } from '../shared/styles.ts';

export const Welcome = Email.component({
  name: 'Welcome',
  props: WelcomeProps,
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: {},
  head: ({ props }) => [EmailHead.preview(`Welcome to Acme, ${props.name}`)],
  view: (h) =>
    Body(h)
      .style(styles.body)
      .children(
        Container(h)
          .style(styles.container)
          .children(
            Img(h)
              .attr('src', 'https://example.com/logo.png')
              .attr('width', '48')
              .attr('height', '48')
              .attr('alt', 'Acme'),
            Heading(h).style(styles.heading).children(`Welcome, ${h.props.name}`),
            Text(h)
              .style(styles.text)
              .children(
                'Thanks for signing up. Your workspace is ready, and your first project is waiting for you.',
              ),
            Section(h)
              .style(styles.actions)
              .children(
                Button(h)
                  .attr('href', 'https://example.com/start')
                  .style(styles.button)
                  .children('Open your workspace'),
              ),
            Text(h)
              .style(styles.text)
              .children(
                'Need a hand? Reply to this email or read the ',
                Link(h)
                  .attr('href', 'https://example.com/docs')
                  .style(styles.link)
                  .children('getting started guide'),
                '.',
              ),
            Footer(h, { props: { reason: 'You get this because you signed up for Acme.' } }),
          ),
      ),
});
