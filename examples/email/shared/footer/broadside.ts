import { Email } from '@broadside/email';
import { Hr, Link, Section, Text } from '@broadside/email/kit';

import { FooterProps } from '../schemas.ts';
import { styles } from '../styles.ts';

export const Footer = Email.template({
  name: 'Footer',
  props: FooterProps,
}).make({
  view: (h) =>
    Section(h).children(
      Hr(h).style(styles.hr),
      Text(h)
        .style(styles.footer)
        .children(
          `${h.props.reason} `,
          Link(h)
            .attr('href', 'https://example.com/preferences')
            .style(styles.link)
            .children('Email preferences'),
        ),
      Text(h).style(styles.footer).children('Acme, 1 Example Street, Springfield'),
    ),
});
