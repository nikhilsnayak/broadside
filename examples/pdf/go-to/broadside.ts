// Ported from react-pdf's apps/examples/src/examples/go-to, MIT License, Copyright (c) 2017-present Diego Muracciole.
import { Pdf } from '@broadside/pdf';
import * as Schema from 'effect/Schema';

import { images } from '../shared/images.ts';
import { metadata } from '../shared/metadata.ts';
import { styles } from './styles.ts';

const page = (h: Pdf.H<never>) => h.page.props({ size: 'A4' }).style(styles.page);

export const GoTo = Pdf.component({
  name: 'GoTo',
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: {},
  view: (h) =>
    h.document
      .props(metadata)
      .children(
        page(h).children(
          h.view.style(styles.headerStripe),
          h.text.style(styles.title).children('Internal Navigation'),
          h.text
            .style(styles.subtitle)
            .children(
              'This example demonstrates how to create internal links that navigate between pages within a PDF document.',
            ),
          h.view
            .style(styles.card)
            .children(
              h.text.style(styles.cardTitle).children('How It Works'),
              h.text
                .style(styles.cardText)
                .children(
                  'Use the Link component with an anchor reference (e.g. #myDest) to point to any element with a matching id attribute. Clicking the link scrolls the viewer directly to that destination.',
                ),
            ),
          h.view
            .style(styles.card)
            .children(
              h.text.style(styles.cardTitle).children('Try It Out'),
              h.text
                .style(styles.cardText)
                .children('Click the link below to jump to the Acme logo on the next page.'),
              h.view
                .style(styles.linkWrapper)
                .children(
                  h.link.props({ src: '#myDest' }).style(styles.link).children('Jump to image'),
                  h.text.style(styles.linkArrow).children('->'),
                ),
            ),
          h.view.style(styles.divider),
          h.text.style(styles.footer).children('Page 1 of 2'),
        ),
        page(h).children(
          h.view.style(styles.headerStripe),
          h.text.style(styles.title).children('Destination'),
          h.text
            .style(styles.subtitle)
            .children(
              'You have arrived at the link destination. The image below is the anchored target.',
            ),
          h.view
            .style(styles.destinationBanner)
            .children(
              h.text.style(styles.destinationBannerText).children('Link Destination Reached'),
            ),
          h.view
            .style(styles.imageCard)
            .children(
              h.text.style(styles.imageLabel).children('Acme logo'),
              h.image.props({ id: 'myDest', src: images.logo }).style(styles.image),
              h.text
                .style(styles.imageCaption)
                .children('This element has id="myDest" matching the link on page 1'),
            ),
          h.view.style(styles.divider),
          h.text.style(styles.footer).children('Page 2 of 2'),
        ),
      ),
});
