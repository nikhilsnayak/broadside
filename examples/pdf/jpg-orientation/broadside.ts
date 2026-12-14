// Ported from react-pdf's apps/examples/src/examples/jpg-orientation, MIT License, Copyright (c) 2017-present Diego Muracciole.
import { Pdf } from '@broadside/pdf';
import * as Schema from 'effect/Schema';

import { metadata } from '../shared/metadata.ts';
import { orientations } from './data.ts';
import { styles } from './styles.ts';

export const JpgOrientation = Pdf.component({
  name: 'JpgOrientation',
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
