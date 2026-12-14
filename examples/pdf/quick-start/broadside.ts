// Ported from react-pdf's apps/site/lib/examples/quick-start.ts, MIT License, Copyright (c) 2017-present Diego Muracciole.
import { Pdf } from '@broadside/pdf';
import * as Schema from 'effect/Schema';

import { metadata } from '../shared/metadata.ts';
import { styles } from './styles.ts';

export const QuickStart = Pdf.component({
  name: 'QuickStart',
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
          h.view.style(styles.header).children(h.text('Field Notes'), h.text('Issue 01')),
          h.text.style(styles.title).children('Documents, written with Effect'),
          h.text
            .style(styles.paragraph)
            .children(
              'Everything on this page is a component. A view lays things out with flexbox, text renders the copy, and styles stay close to the CSS you already write.',
            ),
          h.text
            .style(styles.paragraph)
            .children(
              'Change any value above and render again. No template language, just Effect.',
            ),
        ),
    ),
});
