import type { Pdf } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';

import { drawnIn, words } from './utils/drawn.ts';

type H = Pdf.H<never>;
type Random = () => number;

function randomFrom(seed: number): Random {
  let state = seed;
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

function pick<Item>(random: Random, items: readonly [Item, ...Array<Item>]): Item {
  return items[Math.floor(random() * items.length)] ?? items[0];
}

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

function several<Item>(random: Random, item: () => Item) {
  return Array.from({ length: 1 + Math.floor(random() * 3) }, item);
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

type Start = readonly [left: number, bottom: number];

function overlaps(pages: ReadonlyArray<ReadonlyArray<Start>>) {
  return pages.flatMap((starts) =>
    starts.flatMap(([left, bottom], index) =>
      starts
        .slice(index + 1)
        .filter(
          ([otherLeft, otherBottom]) =>
            Math.abs(left - otherLeft) < 3 && Math.abs(bottom - otherBottom) < 9,
        ),
    ),
  ).length;
}

describe('a page break', () => {
  it.effect.each(Array.from({ length: 200 }, (_, index) => index + 1))(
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

  it.effect.each(Array.from({ length: 200 }, (_, index) => index + 1))(
    'fills every column and stretched box beside a cut in random document %i',
    (seed) =>
      Effect.gen(function* () {
        const random = randomFrom(seed);
        const count = 1 + Math.floor(random() * 2);
        const lines = Array.from({ length: count + 1 }, () => Math.floor(random() * 40) + 1);
        const { boxesByPage, text: starts } = yield* drawnIn({ size: [200, 200] }, (h) => {
          const tooTall = () =>
            h.view.children(
              h.view
                .props({ wrap: false })
                .style({ position: pick(random, ['relative', 'absolute']), height: 170 }),
            );
          const column = (length: number) => {
            const style = { width: 40, marginLeft: 4, backgroundColor: 'red' } as const;
            const kind = random();
            if (kind < 0.4) {
              return h.text
                .style({ ...style, width: 25 })
                .props({ orphans: 1, widows: 1 })
                .children(words(length));
            }
            const height = kind < 0.7 ? 10 : 40;
            return h.view
              .style(style)
              .children(
                ...Array.from({ length: Math.ceil((length * 10) / height) }, () =>
                  h.view.props({ wrap: false }).style({ height }),
                ),
                ...pick(random, [[], [], [tooTall()], [h.view.style({ display: 'none' })]]),
              );
          };
          const edges = pick<Pdf.Style>(random, [
            { top: 0, bottom: 0 },
            { top: 0, height: '100%' },
            { bottom: 0, height: '100%' },
            { height: '100%' },
          ]);
          const bar = { position: 'absolute', left: 0, width: 25, ...edges } as const;
          return [
            h.view.style({ height: Math.floor(random() * 150) }),
            h.view
              .style({ flexDirection: 'row', paddingLeft: 30, backgroundColor: 'blue' })
              .children(
                h.view
                  .style({
                    ...bar,
                    backgroundColor: 'red',
                    justifyContent: pick(random, ['flex-start', 'center', 'flex-end']),
                  })
                  .children(h.text.style({ position: 'relative' }).children('word')),
                ...lines.map(column),
              ),
          ];
        });
        for (const boxes of boxesByPage) {
          const heights = boxes.map((box) => Math.round(Number(box.split(' ')[3])));
          assert.deepStrictEqual(
            heights,
            Array.from({ length: count + 3 }, () => heights[0]),
          );
        }
        assert.isAtLeast(starts.filter(([left]) => left === 20).length, 1);
        assert.isTrue(starts.every(([, bottom]) => bottom <= 180));
      }),
  );

  it.effect.each(Array.from({ length: 200 }, (_, index) => index + 1))(
    'draws no text over floats and repeated headers in random document %i',
    (seed) =>
      Effect.gen(function* () {
        const drawn = (pageHeight: number) =>
          drawnIn({ size: [200, pageHeight] }, (h) => {
            const random = randomFrom(seed);
            const paragraph = () =>
              h.text
                .props({ orphans: pick(random, [1, 2]), widows: pick(random, [1, 2]) })
                .children(words(1 + Math.floor(random() * 50)));
            const beside = () => {
              const float = h.view.props({ wrap: random() < 0.3 }).style({
                float: pick<'left' | 'right'>(random, ['left', 'right']),
                width: 40,
                height: 20 + Math.floor(random() * pick(random, [50, 50, 140])),
                backgroundColor: 'red',
              });
              const other = h.view.props({ wrap: random() < 0.3 }).style({
                float: pick<'left' | 'right'>(random, ['left', 'right']),
                marginTop: Math.floor(random() * 100),
                width: 50,
                height: 20 + Math.floor(random() * 60),
                backgroundColor: 'red',
              });
              const late = h.view.props({ wrap: false }).style({
                float: 'left',
                width: 45,
                height: 20 + Math.floor(random() * 60),
                backgroundColor: 'red',
              });
              const after = [
                ...several(random, paragraph),
                ...pick(random, [[], [late, paragraph()]]),
              ];
              const hidden = h.view.style({
                display: 'none',
                float: pick(random, ['left', 'none']),
              });
              return h.view.style({ paddingTop: pick(random, [0, 0, 30]) }).children(
                ...pick(random, [[], [hidden]]),
                float,
                ...pick(random, [[], [other]]),
                ...after,
                pick(random, [
                  h.view.style({ clear: 'both', height: 10 }),
                  h.view
                    .props({ wrap: false })
                    .style({ clear: 'both' })
                    .children(...Array.from({ length: 8 }, () => h.text.children('word'))),
                  h.text.style({ clear: 'both' }).children(words(1 + Math.floor(random() * 20))),
                  h.view
                    .style({ flexDirection: 'row', flexWrap: 'wrap', clear: 'both' })
                    .children(
                      ...Array.from({ length: 4 }, () =>
                        h.text.style({ width: '50%' }).children('word'),
                      ),
                    ),
                ]),
              );
            };
            const lines = (count: number) =>
              Array.from({ length: count }, () => h.text.children('word'));
            const underHeader = () => {
              const count = 1 + Math.floor(random() * 40);
              return h.view.children(
                h.view.props({ fixed: true }).style({ height: 20, backgroundColor: 'red' }),
                ...lines(count),
                h.text
                  .style({
                    position: 'absolute',
                    left: 80,
                    top: 20 + 10 * Math.floor(random() * count),
                  })
                  .children('word'),
              );
            };
            return [
              h.view.style({ height: Math.floor(random() * 150) }),
              ...several(random, () => (random() < 0.7 ? beside() : underHeader())),
            ];
          }).pipe(
            Effect.map(({ layers, letters, text: starts, textByPage }) => ({
              letters,
              overlaps: overlaps(textByPage),
              end: Math.max(...starts.map(([, bottom]) => bottom)),
              covered: layers.flatMap(({ areas, starts: lines }) =>
                lines.filter(([x, bottom]) =>
                  areas.some(
                    (area) =>
                      x + 20 > area.left &&
                      x < area.right &&
                      bottom > area.top + 1 &&
                      bottom - 9 < area.bottom - 1,
                  ),
                ),
              ),
            })),
          );
        const cut = yield* drawn(200);
        const whole = yield* drawn(20_000);
        assert.deepStrictEqual(whole.covered, []);
        assert.deepStrictEqual(cut.covered, []);
        assert.strictEqual(whole.overlaps, 0);
        assert.strictEqual(cut.overlaps, 0);
        assert.isAtMost(cut.end, 180);
        assert.strictEqual(cut.letters, whole.letters);
      }),
  );

  it.effect.each(Array.from({ length: 200 }, (_, index) => index + 1))(
    'draws each line once beside floats in any kind of parent in random document %i',
    (seed) =>
      Effect.gen(function* () {
        const drawn = (pageHeight: number) =>
          drawnIn({ size: [200, pageHeight] }, (h) => {
            const random = randomFrom(seed);
            const float = () =>
              h.view.props({ wrap: random() < 0.5 }).style({
                float: pick<'left' | 'right'>(random, ['left', 'right']),
                width: 25 + Math.floor(random() * 30),
                height: 15 + Math.floor(random() * 60),
                ...pick(random, [{}, {}, { bottom: 0 }, { top: '50%' }]),
              });
            const text = (width?: number) =>
              h.text
                .props({ orphans: 1, widows: 1 })
                .style({
                  width,
                  clear: pick(random, [undefined, undefined, 'both'] as const),
                  ...pick(random, [
                    {},
                    {},
                    { minHeight: 60 + Math.floor(random() * 150) },
                    { borderBottomWidth: 6 },
                    { paddingBottom: 12 },
                  ]),
                })
                .children(words(1 + Math.floor(random() * 40)));
            const column = () => {
              const placed = pick(random, [
                'flex-start',
                'flex-end',
                'center',
                'reversed',
              ] as const);
              return h.view
                .style(
                  placed === 'reversed'
                    ? { flexDirection: 'column-reverse' }
                    : { justifyContent: placed },
                )
                .children(
                  float(),
                  ...pick(random, [[], [float()]]),
                  ...several(random, () => text()),
                );
            };
            const row = () =>
              h.view
                .style({
                  flexDirection: 'row',
                  alignItems: pick(random, ['stretch', 'center', 'flex-end'] as const),
                })
                .children(float(), text(70), h.view.style({ width: 70 }).children(float(), text()));
            return [
              h.view.style({ height: Math.floor(random() * 150) }),
              ...several(random, () => pick(random, [column, column, row])()),
            ];
          });
        const cut = yield* drawn(200);
        const whole = yield* drawn(20_000);
        assert.strictEqual(overlaps(whole.textByPage), 0);
        assert.strictEqual(overlaps(cut.textByPage), 0);
        assert.isAtMost(Math.max(...cut.text.map(([, bottom]) => bottom)), 180);
        assert.isAtLeast(Math.min(...cut.text.map(([, bottom]) => bottom)), 28);
        assert.strictEqual(cut.letters, whole.letters);
      }),
  );

  it.effect.each(Array.from({ length: 200 }, (_, index) => index + 1))(
    'keeps stretched floats, wide words and tall spread boxes on the page in random document %i',
    (seed) =>
      Effect.gen(function* () {
        let tallest = 0;
        const drawn = (pageHeight: number) =>
          drawnIn({ size: [200, pageHeight] }, (h) => {
            tallest = 0;
            const random = randomFrom(seed);
            const between = (low: number, high: number) => {
              const length = low + Math.floor(random() * (high - low));
              tallest += length;
              return length;
            };
            const float = () => {
              const height = between(15, 75);
              return h.view.props({ wrap: random() < 0.7 }).style({
                float: pick<'left' | 'right'>(random, ['left', 'right']),
                width: 25 + Math.floor(random() * 40),
                ...pick<Pdf.Style>(random, [
                  { height },
                  { height, bottom: 0 },
                  { height: '100%' },
                  { height: '50%' },
                  { top: 0, bottom: 0 },
                ]),
              });
            };
            const text = () => {
              const count = between(1, 30);
              const wide = pick(random, ['', '', 'https://example.com/invoices/2026']);
              return h.text
                .props({ orphans: 1, widows: 1 })
                .style({
                  flexShrink: 0,
                  clear: pick(random, [undefined, undefined, 'both'] as const),
                })
                .children(`${words(count)} ${wide} ${words(count)}`);
            };
            const box = () =>
              h.view
                .style({
                  justifyContent: pick(random, [
                    'flex-start',
                    'flex-end',
                    'center',
                    'space-between',
                    'space-around',
                  ] as const),
                  ...pick<Pdf.Style>(random, [
                    {},
                    {},
                    { minHeight: between(300, 900) },
                    { minHeight: between(100, 600) },
                    { paddingTop: between(0, 300) },
                  ]),
                })
                .children(
                  ...pick(random, [[], [float()], [float(), float()]]),
                  ...several(random, text),
                );
            return [h.view.style({ height: between(0, 150) }), ...several(random, box)];
          });
        const cut = yield* drawn(200);
        const whole = yield* drawn(20_000);
        const bottoms = cut.text.map(([, bottom]) => bottom);
        assert.strictEqual(overlaps(whole.textByPage), 0);
        assert.strictEqual(overlaps(cut.textByPage), 0);
        assert.isAtMost(Math.max(...bottoms), 180);
        assert.isAtLeast(Math.min(...bottoms), 28);
        assert.strictEqual(cut.letters, whole.letters);
        assert.isAtMost(Math.max(...whole.text.map(([, bottom]) => bottom)), 3 * tallest + 300);
      }),
  );

  it.effect.each(Array.from({ length: 200 }, (_, index) => index + 1))(
    'draws every box and word around boxes too tall for a page in random document %i',
    (seed) =>
      Effect.gen(function* () {
        const drawn = (pageHeight: number) =>
          drawnIn({ size: [200, pageHeight] }, (h) => {
            const random = randomFrom(seed);
            let count = 0;
            const color = () => {
              count += 1;
              return { backgroundColor: `rgb(${count}, 0, 0)` };
            };
            const lines = () =>
              h.view
                .style(color())
                .children(
                  ...Array.from({ length: 1 + Math.floor(random() * 25) }, () =>
                    h.text.children('word'),
                  ),
                );
            const tall = () =>
              h.view.props({ wrap: false }).style({ width: 30, height: 170, ...color() });
            const empty = () =>
              h.view.style({
                ...pick<Pdf.Style>(random, [
                  { padding: 5 },
                  { height: 10 },
                  { width: 20, aspectRatio: 1 },
                  { paddingBottom: 5, flexGrow: 1 },
                ]),
                ...color(),
              });
            const content = (depth: number): Pdf.NoTextInput<never> => {
              const kind = random();
              if (depth === 0 || kind < 0.5) {
                return pick(random, [lines, tall, empty, empty])();
              }
              const children = several(random, () => content(depth - 1));
              if (kind < 0.7) {
                return h.view.style(color()).children(...children);
              }
              const columns = children.map((child) => h.view.style({ width: 50 }).children(child));
              return h.view
                .style({
                  flexDirection: 'row',
                  alignItems: pick(random, ['stretch', 'flex-start', 'flex-end']),
                })
                .children(...columns);
            };
            return [
              h.view.style({ height: Math.floor(random() * 150) }),
              ...several(random, () => content(2)),
            ];
          });
        const cut = yield* drawn(200);
        const whole = yield* drawn(20_000);
        assert.deepStrictEqual(
          [...whole.colors].filter((color) => !cut.colors.has(color)),
          [],
        );
        assert.strictEqual(cut.letters, whole.letters);
      }),
  );
});
