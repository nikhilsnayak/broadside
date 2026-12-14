// Ported from react-pdf's apps/examples/src/examples/multiline-text, MIT License, Copyright (c) 2017-present Diego Muracciole.
import { Pdf } from '@broadside/pdf';
import * as Schema from 'effect/Schema';

import { metadata } from '../shared/metadata.ts';
import { styles } from './styles.ts';

export const MultilineText = Pdf.component({
  name: 'MultilineText',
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
          h.text.style(styles.title).children('Multiline Text'),
          h.text
            .style(styles.subtitle)
            .children('Demonstrating inline styling and text wrapping behavior'),

          h.view
            .style(styles.card)
            .children(
              h.text.style(styles.cardLabel).children('Single Line with Highlight'),
              h.text
                .style(styles.bodyText)
                .children(
                  'Single line text with ',
                  h.text.style(styles.highlightBlue).children('inline text highlighted'),
                  ' followed by normal text',
                ),
            ),

          h.view
            .style(styles.card)
            .children(
              h.text.style(styles.cardLabel).children('Multi-Line with Highlight'),
              h.text
                .style(styles.bodyText)
                .children(
                  'This is a longer paragraph with ',
                  h.text.style(styles.highlightBlue).children('inline highlighted text that wraps'),
                  ' across multiple lines to demonstrate how highlighting behaves when text flows naturally within a paragraph',
                ),
            ),

          h.view
            .style(styles.card)
            .children(
              h.text.style(styles.cardLabel).children('Multiple Highlight Colors'),
              h.text
                .style(styles.bodyText)
                .children(
                  'You can combine ',
                  h.text.style(styles.highlightBlue).children('blue highlights'),
                  ' with ',
                  h.text.style(styles.highlightGreen).children('green highlights'),
                  ' and ',
                  h.text.style(styles.highlightAmber).children('amber highlights'),
                  ' in a single paragraph',
                ),
            ),

          h.view
            .style(styles.card)
            .children(
              h.text.style(styles.cardLabel).children('Mixed Inline Styles'),
              h.text
                .style(styles.bodyText)
                .children(
                  'Inline styles can be freely combined: ',
                  h.text.style(styles.highlightBlue).style(styles.bold).children('bold highlight'),
                  ', ',
                  h.text
                    .style(styles.highlightPink)
                    .style(styles.italic)
                    .children('italic highlight'),
                  ', and ',
                  h.text
                    .style(styles.highlightGreen)
                    .style(styles.bold)
                    .style(styles.italic)
                    .children('bold italic highlight'),
                  ' all work together seamlessly',
                ),
            ),

          h.view
            .style(styles.card)
            .children(
              h.text.style(styles.cardLabel).children('Nested Inline Elements'),
              h.text
                .style(styles.bodyText)
                .children(
                  'Text can contain ',
                  h.text
                    .style(styles.bold)
                    .children(
                      'bold sections with ',
                      h.text.style(styles.highlightAmber).children('nested highlights'),
                      ' inside',
                    ),
                  ' and continue with regular text afterward',
                ),
            ),
        ),
    ),
});
