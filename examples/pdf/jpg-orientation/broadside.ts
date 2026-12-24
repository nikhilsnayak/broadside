// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/jpg-orientation

import { Pdf } from '@broadside/pdf';

import { metadata } from '../shared/metadata.ts';
import { orientations } from './data.ts';
import { styles } from './styles.ts';

export const JpgOrientation = Pdf.template({ name: 'JpgOrientation' }).make({
  view: (h) =>
    h.document
      .props(metadata)
      .children(
        h.page
          .style(styles.page)
          .children(
            h.text.style(styles.title).children('JPEG Orientation'),
            h.text
              .style(styles.subtitle)
              .children('All 8 EXIF orientation values rendered correctly by react-pdf'),
            h.view
              .style(styles.grid)
              .children(
                orientations.map((o) =>
                  h.view
                    .style(styles.card)
                    .children(
                      h.text.style(styles.label).children(o.label),
                      h.text.style(styles.desc).children(o.desc),
                      h.image.props({ src: o.src }).style(styles.image),
                    ),
                ),
              ),
          ),
      ),
});
