// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/object-fit

import { Pdf } from '@broadside/pdf';

import { images } from '../shared/images.ts';
import { metadata } from '../shared/metadata.ts';
import { styles } from './styles.ts';

export const ObjectFit = Pdf.template({ name: 'ObjectFit' }).make({
  view: (h) =>
    h.document
      .props(metadata)
      .children(
        h.page
          .style(styles.page)
          .children(
            h.text.style(styles.title).children('Object Fit'),
            h.text.style(styles.subtitle).children('Demonstrating contain, cover, and none modes'),
            h.view
              .style(styles.row)
              .children(
                h.view
                  .style(styles.card)
                  .children(
                    h.text.style(styles.label).children('Contain'),
                    h.view
                      .style(styles.imageContainer)
                      .children(
                        h.image
                          .props({ src: images.landscape })
                          .style({ ...styles.image, objectFit: 'contain' }),
                      ),
                  ),
                h.view
                  .style(styles.card)
                  .children(
                    h.text.style(styles.label).children('Cover'),
                    h.view
                      .style(styles.imageContainer)
                      .children(
                        h.image
                          .props({ src: images.landscape })
                          .style({ ...styles.image, objectFit: 'cover' }),
                      ),
                  ),
              ),
            h.view
              .style(styles.cardFull)
              .children(
                h.text.style(styles.label).children('None'),
                h.view
                  .style(styles.imageContainer)
                  .children(
                    h.image
                      .props({ src: images.landscape })
                      .style({ ...styles.image, objectFit: 'none' }),
                  ),
              ),
          ),
      ),
});
