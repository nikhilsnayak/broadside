import { Email, EmailHead } from '@broadside/email';
import { Body, Button, Container, Heading, Section, Text } from '@broadside/email/kit';
import * as Schema from 'effect/Schema';
import * as Head from 'effect/ui/Head';

import { Footer } from '../shared/footer/broadside.ts';
import { SecurityAlertProps } from '../shared/schemas.ts';
import { alert, darkMode, styles } from '../shared/styles.ts';

export const SecurityAlert = Email.component({
  name: 'SecurityAlert',
  props: SecurityAlertProps,
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: {},
  head: ({ props }) => [
    Head.title('New sign-in to your Acme account'),
    EmailHead.meta({ name: 'color-scheme', content: 'light dark' }),
    EmailHead.meta({ name: 'supported-color-schemes', content: 'light dark' }),
    EmailHead.style(darkMode),
    EmailHead.preview(`New sign-in from ${props.device}`, { useTitleTag: false }),
  ],
  view: (h) => {
    const row = (label: string, value: string) =>
      h.tr(
        h.td.attr('align', 'left').style(alert.label).children(label),
        h.td.attr('align', 'right').style(alert.value).class('dark-text').children(value),
      );
    return Body(h)
      .style(styles.body)
      .class('dark-body')
      .children(
        Container(h, { props: { tdClassName: 'dark-card' } })
          .style(styles.container)
          .children(
            Heading(h, { props: { mt: 0, mb: 16 } })
              .style(alert.heading)
              .class('dark-text')
              .children('New sign-in to your account'),
            Text(h)
              .style(styles.text)
              .children(
                `Hi ${h.props.name}, someone signed in to your Acme account. If it was you, there's nothing to do.`,
              ),
            h.table
              .attr('width', '100%')
              .attr('cellPadding', '0')
              .attr('cellSpacing', '0')
              .attr('role', 'presentation')
              .attr('bgcolor', '#f3f4f6')
              .class('dark-card')
              .style(alert.details)
              .children(
                h.tbody(
                  row('Device', h.props.device),
                  row('Location', h.props.location),
                  row('Time', h.props.time),
                ),
              ),
            h.div(
              h.mso(
                h.p
                  .style(alert.outlook)
                  .children('Outlook may hide this button. Go to example.com/security instead.'),
              ),
            ),
            Section(h)
              .style(styles.actions)
              .children(
                Button(h)
                  .attr('href', 'https://example.com/security')
                  .style(styles.button)
                  .children('Review your account'),
              ),
            Footer(h, {
              props: { reason: 'You get this because of a sign-in to your account.' },
            }),
          ),
      );
  },
});
