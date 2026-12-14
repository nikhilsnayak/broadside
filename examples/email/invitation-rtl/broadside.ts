import { Email, EmailHead } from '@broadside/email';
import { Body, Button, Container, Heading, Section, Text } from '@broadside/email/kit';
import * as Schema from 'effect/Schema';

import { InvitationProps } from '../shared/schemas.ts';
import { styles } from '../shared/styles.ts';

export const Invitation = Email.component({
  name: 'Invitation',
  props: InvitationProps,
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: {},
  head: ({ props }) => [
    EmailHead.lang('ar'),
    EmailHead.dir('rtl'),
    EmailHead.preview(`دعوة للانضمام إلى ${props.team}`),
  ],
  view: (h) =>
    Body(h)
      .style(styles.body)
      .children(
        Container(h)
          .style(styles.container)
          .children(
            Heading(h).style(styles.heading).children(`مرحبًا ${h.props.name}`),
            Text(h)
              .style(styles.text)
              .children(`دعاك ${h.props.inviter} للانضمام إلى فريق ${h.props.team} على Acme.`),
            Section(h)
              .style(styles.actions)
              .children(
                Button(h)
                  .attr('href', 'https://example.com/invite')
                  .style(styles.button)
                  .children('قبول الدعوة'),
              ),
            Text(h).style(styles.footer).children('تنتهي صلاحية هذه الدعوة بعد سبعة أيام.'),
          ),
      ),
});
