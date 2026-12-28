import type { Pdf } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';

import { drawnIn, words } from '../utils/drawn.ts';
import { documents, overlaps, pick, type Random, randomFrom, several } from '../utils/random.ts';

type H = Pdf.H<never>;

const columnStyles = [
  {},
  { flex: 1 },
  { flexGrow: 1 },
  { flexBasis: '30%' },
  { flexBasis: '25%', flexGrow: 1 },
  { width: '45%' },
  { width: 50 },
  { flexGrow: 1, maxWidth: '50%' },
  { flexShrink: 0, width: '25%' },
] as const satisfies ReadonlyArray<Pdf.Style>;

const spacings = [
  {},
  {},
  { marginLeft: '10%' },
  { marginRight: 4 },
  { marginLeft: -6 },
  { marginRight: -6 },
  { left: 5 },
  { right: '5%' },
  { marginTop: '5%' },
  { paddingLeft: '10%' },
  { padding: 4 },
] as const satisfies ReadonlyArray<Pdf.Style>;

const rows = [
  {},
  { justifyContent: 'center' },
  { justifyContent: 'space-between' },
  { columnGap: 5 },
  { flexDirection: 'row-reverse' },
  { flexWrap: 'wrap' },
  { flexWrap: 'wrap', flexDirection: 'row-reverse' },
] as const satisfies ReadonlyArray<Pdf.Style>;

const alignments = ['flex-start', 'center', 'flex-end'] as const;

const fittedColumnStyles = [
  { flexBasis: '30%' },
  { flexBasis: '20%' },
  { width: 40 },
] as const satisfies ReadonlyArray<Pdf.Style>;

function text(h: H, random: Random, style: Pdf.Style): Pdf.NoTextInput<never> {
  return h.text
    .props({ orphans: 1, widows: 1 })
    .style({ ...style, ...pick(random, spacings) })
    .children(words(1 + Math.floor(random() * 30)));
}

function fittedBox(h: H, random: Random): Pdf.NoTextInput<never> {
  const parts = several(random, (): Pdf.NoTextInput<never> => {
    if (random() < 0.3) {
      return text(h, random, {});
    }
    const columns = several(random, () =>
      text(h, random, pick<Pdf.Style>(random, fittedColumnStyles)),
    );
    return h.view.style({ flexDirection: 'row' }).children(...columns);
  });
  return h.view.style({ alignSelf: pick(random, alignments) }).children(...parts);
}

function placedBox(h: H, random: Random): Pdf.NoTextInput<never> {
  const side = pick<Pdf.Style>(random, [{ left: '10%' }, { right: 0 }, { right: 10 }]);
  return h.view
    .style({ position: 'absolute', top: Math.floor(random() * 100), ...side })
    .children(...several(random, () => h.text.children(words(1 + Math.floor(random() * 5)))));
}

function wholeBox(h: H, random: Random, style: Pdf.Style): Pdf.NoTextInput<never> {
  return h.view
    .props({ wrap: false })
    .style(style)
    .children(h.text.children(words(1 + Math.floor(random() * 4))));
}

function sizedBox(h: H, random: Random): Pdf.NoTextInput<never> {
  const oneWord = (count: number) => Array.from({ length: count }, () => h.text.children('word'));
  const columns = several(random, () => {
    const lines = 1 + Math.floor(random() * 25);
    const inside = 1 + Math.floor(random() * 5);
    const column = h.view
      .style({ width: 50 })
      .children(...oneWord(lines), h.view.props({ wrap: false }).children(...oneWord(inside)));
    return { column, height: 10 * (lines + inside) };
  });
  const tallest = Math.max(...columns.map(({ height }) => height));
  const height = tallest + 12 + pick(random, [0, 0, 7]);
  const size = pick<Pdf.Style>(random, [{}, { height }, { minHeight: height }]);
  return h.view
    .style({ flexDirection: 'row', alignItems: 'flex-start', paddingBottom: 12, ...size })
    .children(
      ...columns.map(({ column }) => column),
      h.text.style({ position: 'absolute', bottom: 0, left: 0 }).children('word'),
    );
}

function wrappingRow(h: H, random: Random): Pdf.NoTextInput<never> {
  const item = { width: 30, height: 24 + Math.floor(random() * 10), ...pick(random, spacings) };
  const count = 4 + Math.floor(random() * 24);
  return h.view
    .style({ flexDirection: pick(random, ['row', 'row-reverse']), flexWrap: 'wrap', minWidth: 60 })
    .children(
      ...Array.from({ length: count }, () => h.view.style(item).children(h.text.children('word'))),
    );
}

function row(h: H, random: Random, depth: number): Pdf.NoTextInput<never> {
  const columns = several(random, () => {
    const style = pick(random, columnStyles);
    const kind = random();
    if (kind < 0.1) {
      return wholeBox(h, random, style);
    }
    return kind < 0.6 ? text(h, random, style) : box(h, random, { depth, style });
  });
  return h.view
    .style({ flexDirection: 'row', ...pick(random, rows), ...pick(random, spacings) })
    .children(...columns);
}

function box(
  h: H,
  random: Random,
  { depth, style }: { readonly depth: number; readonly style: Pdf.Style },
): Pdf.NoTextInput<never> {
  const parts = several(random, () => {
    const kind = random();
    if (kind < 0.1) {
      return wrappingRow(h, random);
    }
    return depth === 0 || kind < 0.4 ? text(h, random, {}) : row(h, random, depth - 1);
  });
  return h.view.style({ ...style, ...pick(random, spacings) }).children(...parts);
}

describe('a page break', () => {
  it.effect.each(documents(100))(
    'neither loses, covers nor moves text sideways in random document %i',
    (seed) =>
      Effect.gen(function* () {
        const drawn = (pageHeight: number) =>
          drawnIn({ size: [240, pageHeight] }, (h) => {
            const random = randomFrom(seed);
            const above = h.view.style({ height: Math.floor(random() * 200) });
            const boxes = several(random, () => {
              const kind = random();
              if (kind < 0.2) {
                return sizedBox(h, random);
              }
              return kind < 0.5 ? fittedBox(h, random) : box(h, random, { depth: 2, style: {} });
            });
            return [above, h.view.children(...boxes, placedBox(h, random))];
          }).pipe(
            Effect.map(({ text: starts, textByPage, pages }) => ({
              lefts: starts
                .filter(([, bottom]) => bottom <= pageHeight - 20)
                .map(([left]) => left)
                .toSorted((a, b) => a - b),
              overlaps: overlaps(textByPage),
              pages,
              end: Math.max(...starts.map(([, bottom]) => bottom)),
            })),
          );
        const cut = yield* drawn(240);
        const whole = yield* drawn(20_000);
        assert.deepStrictEqual(cut.lefts, whole.lefts);
        assert.isAtMost(cut.overlaps, whole.overlaps);
        assert.isAtMost(cut.pages, Math.ceil(whole.end / 140));
      }),
  );
});
