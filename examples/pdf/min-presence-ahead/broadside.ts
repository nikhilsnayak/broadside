// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/min-presence-ahead

import { Pdf } from '@broadside/pdf';

import { metadata } from '../shared/metadata.ts';
import { palette } from './data.ts';
import { styles } from './styles.ts';

export const MinPresenceAhead = Pdf.template({ name: 'MinPresenceAhead' }).make({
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
