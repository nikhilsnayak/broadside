// Ported from react-pdf's apps/examples/src/examples/duplicated-images, MIT License, Copyright (c) 2017-present Diego Muracciole.
import { Pdf } from '@broadside/pdf';
import * as Schema from 'effect/Schema';

import { images } from '../shared/images.ts';
import { metadata } from '../shared/metadata.ts';
import { styles } from './styles.ts';

export const DuplicatedImages = Pdf.component({
  name: 'DuplicatedImages',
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
            h.text.style(styles.title).children('Duplicated Images'),
            h.text
              .style(styles.subtitle)
              .children(
                'The same image source rendered multiple times — react-pdf deduplicates the embedded data automatically',
              ),
            h.view
              .style(styles.card)
              .children(
                h.text.style(styles.label).children('Full Width'),
                h.image.props({ src: images.portrait }).style(styles.imageWide),
              ),
            h.view
              .style(styles.row)
              .children(
                h.view
                  .style(styles.halfCard)
                  .children(
                    h.text.style(styles.label).children('Half Width (Left)'),
                    h.image.props({ src: images.portrait }).style(styles.imageNarrow),
                  ),
                h.view
                  .style(styles.halfCard)
                  .children(
                    h.text.style(styles.label).children('Half Width (Right)'),
                    h.image.props({ src: images.portrait }).style(styles.imageNarrow),
                  ),
              ),
            h.view
              .style(styles.card)
              .children(
                h.text.style(styles.label).children('Full Width (Repeated)'),
                h.image.props({ src: images.portrait }).style(styles.imageWide),
              ),
            h.view
              .style(styles.footer)
              .children(
                h.text
                  .style(styles.footerText)
                  .children('All four images reference the same source file'),
                h.text.style(styles.footerText).children('Embedded once in the PDF'),
              ),
          ),
      ),
});
