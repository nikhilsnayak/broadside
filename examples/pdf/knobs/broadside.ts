// Ported from react-pdf's apps/examples/src/examples/knobs, MIT License, Copyright (c) 2017-present Diego Muracciole.
import { Pdf } from '@broadside/pdf';
import * as Schema from 'effect/Schema';

import { metadata } from '../shared/metadata.ts';
import { styles } from './styles.ts';

const slider = (h: Pdf.H<never>, value: number) =>
  h.view
    .style(styles.sliderRow)
    .children(
      h.text.style(styles.valueLabel).children(`${value}%`),
      h.view
        .style(styles.track)
        .children(
          h.view.style({ ...styles.trackFill, width: `${value}%` }),
          h.view
            .style({ ...styles.knob, left: `${Math.max(0, value - 2)}%` })
            .children(h.text.style(styles.knobLabel).children(`${value}`)),
        ),
      h.text.style(styles.endLabel).children('100%'),
    );

export const Knobs = Pdf.component({
  name: 'Knobs',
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
          h.text.style(styles.title).children('Slider Knobs'),
          h.text
            .style(styles.subtitle)
            .children('Absolute positioning and percentage-based layouts'),
          ...[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((value) => slider(h, value)),
          h.view
            .style(styles.footer)
            .children(
              h.text
                .style(styles.footerText)
                .children(
                  'Demonstrates percentage widths, absolute positioning, and border radius',
                ),
            ),
        ),
    ),
});
