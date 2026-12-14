// Ported from react-pdf's apps/examples/src/examples/min-presence-ahead, MIT License, Copyright (c) 2017-present Diego Muracciole.
import { Pdf } from '@broadside/pdf';
import * as Schema from 'effect/Schema';

import { metadata } from '../shared/metadata.ts';
import { palette } from './data.ts';
import { styles } from './styles.ts';

export const MinPresenceAhead = Pdf.component({
  name: 'MinPresenceAhead',
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: {},
  view: (h) =>
    h.document.props(metadata).children(
      h.page.style(styles.page).children(
        ...palette.map((color, i) => {
          const minPresenceAhead = i === 8 ? 82 : 0;

          return h.view
            .props({ wrap: false, minPresenceAhead: i === 8 ? 90 : 0 })
            .style(styles.block)
            .style({ backgroundColor: color })
            .children(
              h.text.children(`Index: ${i}`),
              h.text.children(`MinPresenceAhead: ${minPresenceAhead}`),
            );
        }),
      ),
    ),
});
