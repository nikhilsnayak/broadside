// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/transform-origin

import { Pdf } from '@broadside/pdf';

import { metadata } from '../shared/metadata.ts';
import { origins } from './data.ts';
import { styles } from './styles.ts';

function box(h: Pdf.H<never>, origin: string) {
  return h.view
    .style(styles.cell)
    .children(
      h.text.style(styles.label).children(origin),
      h.view.props({ debug: true }).style({ ...styles.box, transformOrigin: origin }),
    );
}

export const TransformOrigin = Pdf.template({ name: 'TransformOrigin' }).make({
  view: (h) =>
    h.document
      .props(metadata)
      .children(
        h.page
          .style(styles.page)
          .children(
            h.text.style(styles.title).children('Transform Origin'),
            h.text
              .style(styles.subtitle)
              .children(
                'All supported transformOrigin values — keywords, numbers, pairs, and units',
              ),
            h.view.style(styles.grid).children(...origins.map((origin) => box(h, origin))),
            h.view
              .style(styles.footer)
              .children(
                h.text
                  .style(styles.footerText)
                  .children('Each box has its transformOrigin set to the value shown in its label'),
              ),
          ),
      ),
});
