import { Pdf } from '@broadside/pdf';
import { List } from '@broadside/pdf/kit';
import * as Schema from 'effect/Schema';

import { metadata } from '../shared/metadata.ts';
import { styles } from './styles.ts';

const letters = (index: number) => `${String.fromCharCode(97 + index)})`;

export const ListExample = Pdf.component({
  name: 'ListExample',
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
          h.text.style(styles.title).children('Launch checklist'),
          h.text.style(styles.heading).children('Before'),
          List(h, {
            props: {
              items: [
                'Freeze the release branch and tag the candidate build.',
                'Run the migration on a copy of production and compare row counts before and after, table by table.',
                h.text.children(
                  h.text.style(styles.bold).children('Tell support'),
                  ' what changes.',
                ),
              ],
            },
          }),
          h.text.style(styles.heading).children('On the day'),
          List(h, {
            props: {
              marker: (index) => `${index + 1}.`,
              items: [
                'Deploy behind the flag.',
                h.view.children(
                  h.text('Turn the flag on for:'),
                  List(h, {
                    props: {
                      marker: letters,
                      items: ['staff accounts', 'one percent of users', 'everyone'],
                    },
                  }),
                ),
                'Watch the error rate for an hour.',
              ],
            },
          }),
        ),
    ),
});
