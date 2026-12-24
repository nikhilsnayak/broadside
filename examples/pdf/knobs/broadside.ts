// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/knobs

import { Pdf } from '@broadside/pdf';

import { metadata } from '../shared/metadata.ts';
import { styles } from './styles.ts';

function slider(h: Pdf.H<never>, value: number) {
  return h.view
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
}

export const Knobs = Pdf.template({ name: 'Knobs' }).make({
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
