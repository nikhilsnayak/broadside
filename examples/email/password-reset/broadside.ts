import { Email, EmailHead } from '@broadside/email';
import { Body, Button, CodeInline, Container, Heading, Link, Text } from '@broadside/email/kit';
import * as Schema from 'effect/Schema';

import { Footer } from '../shared/footer/broadside.ts';
import { PasswordResetProps } from '../shared/schemas.ts';
import { code, styles } from '../shared/styles.ts';

export const PasswordReset = Email.component({
  name: 'PasswordReset',
  props: PasswordResetProps,
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: {},
  head: () => [
    EmailHead.font({
      fontFamily: 'Inter',
      fallbackFontFamily: ['Helvetica', 'Arial', 'sans-serif'],
      webFont: { url: 'https://example.com/fonts/inter.woff2', format: 'woff2' },
    }),
    EmailHead.preview('Reset your Acme password'),
  ],
  view: (h) =>
    Body(h)
      .style(styles.body)
      .children(
        Container(h)
          .style(styles.container)
          .children(
            Heading(h).style(styles.heading).children('Reset your password'),
            Text(h)
              .style(styles.text)
              .children(
                `Hi ${h.props.name}, someone asked to reset the password for your Acme account. Enter this code, or use the button below. It expires in 15 minutes.`,
              ),
            Text(h).style(styles.text).children(CodeInline(h).style(code).children(h.props.code)),
            Button(h)
              .attr('href', 'https://example.com/reset')
              .style(styles.button)
              .children('Choose a new password'),
            Text(h)
              .style(styles.text)
              .children(
                "If you didn't ask for this, ignore this email or ",
                Link(h)
                  .attr('href', 'https://example.com/support')
                  .style(styles.link)
                  .children('tell us'),
                '.',
              ),
            Footer(h, {
              props: { reason: 'You get this because someone asked to reset your password.' },
            }),
          ),
      ),
});
