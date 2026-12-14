// Ported from react-pdf's apps/examples/src/examples/transform-origin, MIT License, Copyright (c) 2017-present Diego Muracciole.
import { Pdf } from '@broadside/pdf';
import * as Schema from 'effect/Schema';

import { metadata } from '../shared/metadata.ts';
import { origins } from './data.ts';
import { styles } from './styles.ts';

const box = (h: Pdf.H<never>, origin: string) =>
  h.view
    .style(styles.cell)
    .children(
      h.text.style(styles.label).children(origin),
      h.view.props({ debug: true }).style({ ...styles.box, transformOrigin: origin }),
    );

export const TransformOrigin = Pdf.component({
  name: 'TransformOrigin',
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
            h.text.style(styles.title).children('Transform Origin'),
            h.text
              .style(styles.subtitle)
              .children(
                'All supported transformOrigin values — keywords, numbers, pairs, and units',
              ),
            h.view.style(styles.grid).children(...origins.map((origin) => box(h, origin))),
            h.view
              .style(styles.footer)
              .children(
                h.text
                  .style(styles.footerText)
                  .children('Each box has its transformOrigin set to the value shown in its label'),
              ),
          ),
      ),
});
