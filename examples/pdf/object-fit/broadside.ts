// Ported from react-pdf's apps/examples/src/examples/object-fit, MIT License, Copyright (c) 2017-present Diego Muracciole.
import { Pdf } from '@broadside/pdf';
import * as Schema from 'effect/Schema';

import { images } from '../shared/images.ts';
import { metadata } from '../shared/metadata.ts';
import { styles } from './styles.ts';

export const ObjectFit = Pdf.component({
  name: 'ObjectFit',
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: {},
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
