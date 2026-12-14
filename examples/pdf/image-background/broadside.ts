// Ported from react-pdf's apps/examples/src/examples/image-background, MIT License, Copyright (c) 2017-present Diego Muracciole.
import { Pdf } from '@broadside/pdf';
import * as Schema from 'effect/Schema';

import { images } from '../shared/images.ts';
import { metadata } from '../shared/metadata.ts';
import { styles } from './styles.ts';

export const ImageBackgroundExample = Pdf.component({
  name: 'ImageBackgroundExample',
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: {},
  view: (h) =>
    h.document.props(metadata).children(
      h.page
        .props({ size: 'A4' })
        .style(styles.page)
        .children(
          h.text.style(styles.title).children('Image Background'),
          h.text
            .style(styles.subtitle)
            .children('Renders an image behind its children using the ImageBackground component'),
          h.view.style(styles.card).children(
            h.text.style(styles.label).children('Hero Section (Dark Overlay)'),
            h.imageBackground
              .props({ src: images.landscape })
              .style(styles.hero)
              .children(
                h.view
                  .style(styles.heroOverlay)
                  .children(
                    h.text.style(styles.heroTitle).children('ImageBackground'),
                    h.text
                      .style(styles.heroSubtitle)
                      .children('Text layered over a background image'),
                  ),
              ),
          ),
          h.view.style(styles.row).children(
            h.view.style(styles.halfCard).children(
              h.text.style(styles.label).children('Card with Image'),
              h.imageBackground
                .props({ src: images.landscape })
                .style(styles.cardImage)
                .children(
                  h.view
                    .style(styles.cardOverlay)
                    .children(
                      h.text.style(styles.cardTitle).children('Forest'),
                      h.text.style(styles.cardDescription).children('Content over the background'),
                    ),
                ),
            ),
            h.view.style(styles.halfCard).children(
              h.text.style(styles.label).children('Different Source'),
              h.imageBackground
                .props({ src: images.dusk })
                .style(styles.cardImage)
                .children(
                  h.view
                    .style(styles.cardOverlay)
                    .children(
                      h.text.style(styles.cardTitle).children('River'),
                      h.text
                        .style(styles.cardDescription)
                        .children('Each card uses a different image'),
                    ),
                ),
            ),
          ),
          h.view.style(styles.card).children(
            h.text.style(styles.label).children('Banner (Light Overlay)'),
            h.imageBackground
              .props({ src: images.dusk })
              .style(styles.banner)
              .children(
                h.view
                  .style(styles.bannerOverlay)
                  .children(
                    h.text.style(styles.bannerTitle).children('Light overlay pattern'),
                    h.text
                      .style(styles.bannerText)
                      .children(
                        'A semi-transparent white overlay keeps text readable over busy backgrounds. Combine ImageBackground with any layout.',
                      ),
                  ),
              ),
          ),
          h.view
            .style(styles.footer)
            .children(
              h.text
                .style(styles.footerText)
                .children('ImageBackground accepts the same props as Image plus children'),
            ),
        ),
    ),
});
