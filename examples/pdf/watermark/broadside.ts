import { Pdf } from '@broadside/pdf';
import { Watermark } from '@broadside/pdf/kit';
import * as Schema from 'effect/Schema';

import { metadata } from '../shared/metadata.ts';
import { paragraphs } from './data.ts';
import { styles } from './styles.ts';

export const WatermarkExample = Pdf.component({
  name: 'WatermarkExample',
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: {},
  view: (h) =>
    h.document.props(metadata).children(
      h.page
        .props({ size: 'A5' })
        .style(styles.page)
        .children(
          Watermark(h, { props: { text: 'DRAFT' } }).style(styles.draft),
          h.text.style(styles.title).children('Services agreement'),
          ...paragraphs.map((paragraph) => h.text.style(styles.paragraph).children(paragraph)),
        ),
    ),
});
