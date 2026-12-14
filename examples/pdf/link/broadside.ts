// Ported from react-pdf's apps/examples/src/examples/link, MIT License, Copyright (c) 2017-present Diego Muracciole.
import { Pdf } from '@broadside/pdf';
import * as Schema from 'effect/Schema';

import { metadata } from '../shared/metadata.ts';
import { styles } from './styles.ts';

export const LinkExample = Pdf.component({
  name: 'LinkExample',
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: {},
  view: (h) =>
    h.document.props(metadata).children(
      h.page.style(styles.page).children(
        h.text.style(styles.title).children('Link Examples'),
        h.text
          .style(styles.subtitle)
          .children('Demonstrating the various ways links can be used in react-pdf documents'),
        h.view
          .style(styles.card)
          .children(
            h.text.style(styles.cardLabel).children('Basic Text Link'),
            h.link
              .props({ src: 'https://example.com/basic' })
              .style(styles.linkText)
              .children('Visit Example'),
          ),
        h.view
          .style(styles.card)
          .children(
            h.text.style(styles.cardLabel).children('Styled Inline Text Link'),
            h.link
              .props({ src: 'https://example.com/inline' })
              .style(styles.linkText)
              .children(
                'A link with ',
                h.text.style(styles.highlight).children('highlighted'),
                ' inline text',
              ),
          ),
        h.view.style(styles.card).children(
          h.text.style(styles.cardLabel).children('Nested Text Link'),
          h.link
            .props({ src: 'https://example.com/nested' })
            .style(styles.linkText)
            .children(
              h.text.children(
                'Wrapped text with ',
                h.text.style(styles.highlight).children('highlighted'),
                ' nested content',
              ),
            ),
        ),
        h.view
          .style(styles.card)
          .children(
            h.text.style(styles.cardLabel).children('View as Link'),
            h.link
              .props({ src: 'https://example.com/view' })
              .children(
                h.view
                  .style(styles.viewLink)
                  .children(h.text.style(styles.viewLinkIcon).children('Go')),
              ),
          ),
        h.view
          .style(styles.card)
          .children(
            h.text.style(styles.cardLabel).children('View Link with Uniform hitSlop'),
            h.link
              .props({ src: 'https://example.com/hit-slop', hitSlop: 20 })
              .children(
                h.view
                  .style(styles.hitSlopView)
                  .children(h.text.style(styles.hitSlopIcon).children('Tap')),
              ),
            h.text
              .style(styles.hitSlopNote)
              .children('hitSlop: 20px on all sides expands the tappable area'),
          ),
        h.view.style(styles.card).children(
          h.text.style(styles.cardLabel).children('Text Link with Directional hitSlop'),
          h.link
            .props({
              src: 'https://example.com/directional-hit-slop',
              hitSlop: { top: 10, bottom: 10 },
            })
            .style(styles.linkText)
            .children('Link with vertical hitSlop'),
          h.text
            .style(styles.hitSlopNote)
            .children('hitSlop: 10px top and bottom for a taller tap target'),
        ),
      ),
    ),
});
