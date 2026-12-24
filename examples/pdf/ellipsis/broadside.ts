// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/ellipsis

import { Pdf } from '@broadside/pdf';

import { metadata } from '../shared/metadata.ts';
import { longText, sampleText } from './data.ts';
import { styles } from './styles.ts';

function widthCard(h: Pdf.H<never>, label: string, width: number) {
  return h.view
    .style({ flex: 1 })
    .children(
      h.view
        .style(styles.card)
        .children(
          h.text.style(styles.label).children(label),
          h.view.style({ width }).children(h.text.style(styles.ellipsisText).children(sampleText)),
        ),
    );
}

function linesCard(h: Pdf.H<never>, maxLines: number) {
  return h.view
    .style(styles.card)
    .children(
      h.text.style(styles.label).children(`Max Lines: ${maxLines}`),
      h.text.style({ ...styles.ellipsisText, maxLines }).children(longText),
    );
}

export const Ellipsis = Pdf.template({ name: 'Ellipsis' }).make({
  view: (h) =>
    h.document
      .props(metadata)
      .children(
        h.page
          .style(styles.page)
          .children(
            h.text.style(styles.title).children('Text Ellipsis'),
            h.text
              .style(styles.subtitle)
              .children('Demonstrating text truncation behavior at various widths and line limits'),
            h.text.style(styles.sectionTitle).children('Single Line at Different Widths'),
            h.view
              .style(styles.row)
              .children(widthCard(h, 'Width: 70pt', 70), widthCard(h, 'Width: 120pt', 120)),
            h.view
              .style(styles.row)
              .children(
                widthCard(h, 'Width: 200pt', 200),
                h.view
                  .style({ flex: 1 })
                  .children(
                    h.view
                      .style(styles.card)
                      .children(
                        h.text.style(styles.label).children('Full Width'),
                        h.text.style(styles.ellipsisText).children(sampleText),
                      ),
                  ),
              ),
            h.text.style(styles.sectionTitle).children('Multi-Line Truncation'),
            linesCard(h, 2),
            linesCard(h, 3),
            h.text.style(styles.sectionTitle).children('Comparison: No Truncation'),
            h.view
              .style(styles.card)
              .children(
                h.text.style(styles.label).children('Full Text (no ellipsis)'),
                h.text.style({ fontSize: 11, color: '#333333' }).children(longText),
              ),
          ),
      ),
});
