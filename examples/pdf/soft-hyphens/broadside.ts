// Ported from react-pdf's apps/examples/src/examples/soft-hyphens, MIT License, Copyright (c) 2017-present Diego Muracciole.
import { Pdf } from '@broadside/pdf';
import * as Schema from 'effect/Schema';

import { metadata } from '../shared/metadata.ts';
import { dutchWord, finnishWord, germanWord, widths } from './data.ts';
import { styles } from './styles.ts';

const fullWidth = (h: Pdf.H<never>, label: string, word: string) =>
  h.view
    .style(styles.card)
    .children(h.text.style(styles.label).children(label), h.text.style(styles.text).children(word));

const constrained = (h: Pdf.H<never>, label: string, word: string) =>
  h.view
    .style(styles.card)
    .children(
      h.text.style(styles.label).children(label),
      h.view
        .style({ flexDirection: 'row', gap: 12, marginTop: 4 })
        .children(
          ...widths.map((w) =>
            h.view
              .style({ ...styles.constrainedBox, width: w })
              .children(
                h.text.style({ fontSize: 7, color: '#aaa', marginBottom: 4 }).children(`${w}pt`),
                h.text.style(styles.textSmall).children(word),
              ),
          ),
        ),
    );

const rowCard = (h: Pdf.H<never>, label: string, width: number) =>
  h.view
    .style(styles.rowCard)
    .children(
      h.text.style(styles.label).children(label),
      h.view
        .style({ ...styles.constrainedBox, width })
        .children(h.text.style(styles.textSmall).children(finnishWord)),
    );

export const SoftHyphens = Pdf.component({
  name: 'SoftHyphens',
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
            h.text.style(styles.title).children('Soft Hyphens'),
            h.text
              .style(styles.subtitle)
              .children(
                'Demonstrating automatic word breaking with the Unicode soft hyphen character (U+00AD) at various container widths',
              ),
            fullWidth(h, 'Full Width — Dutch compound word', dutchWord),
            fullWidth(h, 'Full Width — German compound word', germanWord),
            fullWidth(h, 'Full Width — Finnish compound word', finnishWord),
            constrained(h, 'Constrained widths — Same word at 80pt, 120pt, and 180pt', dutchWord),
            constrained(
              h,
              'Constrained widths — German word at 80pt, 120pt, and 180pt',
              germanWord,
            ),
            h.view
              .style(styles.row)
              .children(
                rowCard(h, 'Narrow (80pt)', 80),
                rowCard(h, 'Medium (120pt)', 120),
                rowCard(h, 'Wide (180pt)', 180),
              ),
          ),
      ),
});
