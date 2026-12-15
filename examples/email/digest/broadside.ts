import { Email, EmailHead } from '@broadside/email';
import { Body, Container, Markdown } from '@broadside/email/kit';

import { Footer } from '../shared/footer/broadside.ts';
import { DigestProps } from '../shared/schemas.ts';
import { styles } from '../shared/styles.ts';

export const Digest = Email.template({
  name: 'Digest',
  props: DigestProps,
}).make({
  head: () => [EmailHead.preview('This week in Acme')],
  view: (h) =>
    Body(h)
      .style(styles.body)
      .children(
        Container(h)
          .style(styles.container)
          .children(
            Markdown(h, {
              props: {
                source: h.props.source,
                markdownCustomStyles: { h1: { fontSize: '28px' }, h2: { fontSize: '20px' } },
              },
            }).style({ color: '#374151' }),
            Footer(h, {
              props: { reason: 'You get this weekly because you follow these projects.' },
            }),
          ),
      ),
});
