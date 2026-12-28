import type { Pdf } from '@broadside/pdf';
import { List } from '@broadside/pdf/kit';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';

import { blue, drawnIn, red, rowStyle, words } from '../utils/drawn.ts';
import { textStarts } from '../utils/read.ts';
import { render } from '../utils/render.ts';

describe('rows cut by the end of a page', () => {
  it.effect('keeps its column when the one before it ends', () =>
    Effect.gen(function* () {
      const { pages, text } = yield* drawnIn({ size: [200, 100] }, (h) => [
        h.view
          .style({ flexDirection: 'row', alignItems: 'flex-start' })
          .children(
            h.view.style({ width: 50, height: 10 }),
            h.text.style({ flex: 1 }).children(words(30)),
          ),
      ]);
      assert.strictEqual(pages, 2);
      assert.deepStrictEqual(
        text.map(([x]) => x),
        [70, 70, 70, 70, 70, 70, 70, 70],
      );
    }),
  );

  it.effect('moves what cannot wrap from inside a row or view, with what is beside it', () =>
    Effect.gen(function* () {
      const unbreakable = (h: Pdf.H<never>) =>
        h.view.props({ wrap: false }).style({ height: 30, ...red });
      const row = yield* drawnIn({ size: [200, 100] }, (h) => [
        h.view.style({ height: 40, ...blue }),
        h.view
          .style({ flexDirection: 'row' })
          .children(
            h.view.style({ flex: 1 }).children(unbreakable(h)),
            h.view.style({ flex: 1 }).children(h.text.children('word')),
          ),
      ]);
      const nested = yield* drawnIn({ size: [200, 100] }, (h) => [
        h.view.style({ height: 40, ...blue }),
        h.view.children(h.view.children(unbreakable(h))),
      ]);
      assert.deepStrictEqual(row.boxes, ['20 20 160 40', '0 0 80 30']);
      assert.deepStrictEqual(row.text, [[100, 29]]);
      assert.deepStrictEqual(nested.boxes, ['20 20 160 40', '0 0 160 30']);
    }),
  );

  it.effect('keeps the place of columns beside hidden ones, auto margins and wrapped rows', () =>
    Effect.gen(function* () {
      const column = (h: Pdf.H<never>) => h.text.style({ width: 60 }).children(words(60));
      const hidden = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ ...rowStyle, columnGap: 20 })
          .children(h.view.style({ display: 'none' }), column(h)),
      ]);
      const auto = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style(rowStyle)
          .children(h.view.style({ width: 50, height: 10, marginRight: 'auto' }), column(h)),
      ]);
      const wrapped = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ ...rowStyle, flexWrap: 'wrap' })
          .children(
            h.view.style({ width: 60, height: 10 }),
            column(h),
            h.view.style({ width: 100, height: 20, ...red }),
          ),
      ]);
      for (const [{ pages, text }, left] of [
        [hidden, 20],
        [auto, 120],
        [wrapped, 80],
      ] as const) {
        assert.strictEqual(pages, 2);
        assert.isTrue(text.every(([x]) => x === left));
      }
      assert.deepStrictEqual(
        wrapped.boxes.map((box) => box.split(' ').map(Number).map(Math.round)),
        [[0, 140, 100, 20]],
      );
    }),
  );

  it.effect('keeps percentage widths in a centered row', () =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ alignItems: 'center' })
          .children(
            h.view
              .style(rowStyle)
              .children(
                h.view.style({ width: '30%', height: 250, ...red }),
                h.view.style({ width: 80, height: 250, ...blue }),
              ),
          ),
      ]);
      assert.deepStrictEqual(boxes, ['0 0 48 160', '48 0 80 160', '0 0 48 90', '48 0 80 90']);
    }),
  );

  it.effect('moves a row with a column that has no room before the page end', () =>
    Effect.gen(function* () {
      const { pages, boxes, text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 130 }),
        h.view
          .style(rowStyle)
          .children(
            h.view.style({ width: 40, height: 50, ...red }).props({ wrap: false }),
            h.text.children('word'),
          ),
      ]);
      assert.strictEqual(pages, 2);
      assert.deepStrictEqual(boxes, ['0 0 40 50']);
      assert.deepStrictEqual(text, [[60, 29]]);
    }),
  );

  it.effect('keeps a column that starts just before the page end on the page after it', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ ...rowStyle, alignItems: 'flex-end', minHeight: 185 })
          .children(h.text.children('word'), h.text.children(words(12))),
      ]);
      assert.isTrue(text.every(([, top]) => top <= 180));
    }),
  );

  it.effect('splits a row whose centered label is below the page end', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 100 }),
        h.view
          .style(rowStyle)
          .children(
            h.view.style({ width: 40, justifyContent: 'center' }).children(h.text.children('q')),
            h.text.style({ width: 40 }).children(words(16)),
          ),
      ]);
      assert.deepStrictEqual(text[0], [60, 129]);
    }),
  );

  it.effect('moves a box that cannot wrap, stretched by the long column beside it', () =>
    Effect.gen(function* () {
      const { pages, text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 130 }),
        h.view.style(rowStyle).children(
          h.view
            .style({ width: 40 })
            .props({ wrap: false })
            .children(h.text.children(words(4))),
          h.text.style({ width: 30 }).children(words(20)),
        ),
      ]);
      assert.strictEqual(pages, 3);
      assert.deepStrictEqual(text.slice(0, 4), [
        [20, 29],
        [20, 39],
        [20, 49],
        [20, 59],
      ]);
    }),
  );

  it.effect('keeps the marker of a list item with the start of its text', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 145 }),
        List(h, { props: { items: [h.text.children(words(20))] } }),
      ]);
      assert.deepStrictEqual(text.slice(0, 2), [
        [20, 29],
        [34, 29],
      ]);
    }),
  );

  it.effect('shrinks the columns of a row beside a very long one', () =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn({ size: [200, 5000] }, (h) => [
        h.view
          .style({ ...rowStyle, gap: 10 })
          .children(
            h.view.style({ width: '50%', height: 10, ...red }),
            h.view.style({ width: '50%' }).children(h.view.style({ height: 101_000 })),
          ),
      ]);
      assert.deepStrictEqual(boxes, ['0 0 75 10']);
    }),
  );

  it.effect('keeps columns that fill a wrapping row on one line when it is cut', () =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn({ size: [143, 200] }, (h) => [
        h.view.style({ height: 140 }),
        h.view
          .style({ flexDirection: 'row', flexWrap: 'wrap' })
          .children(
            ...Array.from({ length: 3 }, () =>
              h.view.style({ flexBasis: (103 / 3) * 0.9, flexGrow: 1, height: 40, ...red }),
            ),
          ),
      ]);
      assert.deepStrictEqual(new Set(boxes.map((box) => box.split(' ')[1])), new Set(['0']));
    }),
  );

  it.effect('draws the box of a column on the pages before its content', () =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn({ size: [300, 300] }, (h) => [
        h.view.style({ height: 160 }),
        h.view
          .style(rowStyle)
          .children(
            h.view
              .style({ width: 60, justifyContent: 'flex-end', ...red })
              .children(h.text.children('Side')),
            h.view.style({ width: 100, height: 250 }),
          ),
      ]);
      assert.deepStrictEqual(boxes, ['0 0 60 100', '0 0 60 150']);
    }),
  );

  it.effect('keeps a card that fits when only a column in the row stretches it', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [300, 300] }, (h) => [
        h.view.style({ height: 150 }),
        h.view
          .style(rowStyle)
          .children(
            h.view
              .style({ width: 100 })
              .children(
                h.view.props({ wrap: false }).style({ flex: 1 }).children(h.text.children('Card')),
              ),
            h.text.style({ flex: 1 }).children(words(200)),
          ),
      ]);
      assert.deepStrictEqual(text[0], [20, 179]);
    }),
  );

  it.effect('moves a row with a box that cannot wrap when only stretching hides its height', () =>
    Effect.gen(function* () {
      const drawn = (style: Pdf.Style, last: Pdf.Style) =>
        drawnIn({ size: [300, 300] }, (h) => [
          h.view.style({ height: 195 }),
          h.view.style(rowStyle).children(
            h.view
              .props({ wrap: false })
              .style({ width: 120, ...style })
              .children(
                h.view.style({ height: 60 }),
                h.text.children('Name'),
                h.text.style(last).children('More'),
              ),
            h.text.style({ flex: 1 }).children(words(60)),
          ),
        ]);
      const pinned = yield* drawn({}, { marginTop: 'auto' });
      const growing = yield* drawn({}, { flexGrow: 1 });
      const spread = yield* drawn({ justifyContent: 'space-between' }, {});
      assert.deepStrictEqual(
        [pinned, growing, spread].map(({ text }) => text[0]),
        [
          [20, 89],
          [20, 89],
          [20, 99],
        ],
      );
    }),
  );

  it.effect('keeps a wrapping list that cannot split on a page it fits', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [300, 300] }, (h) => [
        h.view.style({ height: 150 }),
        h.view.style(rowStyle).children(
          h.view
            .props({ wrap: false })
            .style({ width: 100, flexDirection: 'row', flexWrap: 'wrap' })
            .children(
              ...['one', 'two', 'three'].map((tag) =>
                h.view.style({ width: 45, height: 14 }).children(h.text.children(tag)),
              ),
            ),
          h.text.style({ flex: 1 }).children(words(200)),
        ),
      ]);
      assert.deepStrictEqual(text[0], [20, 179]);
    }),
  );

  it.effect('keeps equal columns equal when their row moves to the next page', () =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 130 }),
        h.view.style(rowStyle).children(
          h.view.style({ flex: 1, ...red }).children(h.text.children(words(12))),
          h.view
            .props({ wrap: false })
            .style({ flex: 1, ...blue })
            .children(h.text.children(words(24))),
        ),
      ]);
      assert.deepStrictEqual(
        boxes.map((box) => box.split(' ')[2]),
        ['80', '80'],
      );
    }),
  );

  it.effect.each([
    { name: 'flexBasis', style: { flexBasis: '30%' } },
    { name: 'padding', style: { width: 48, paddingLeft: '10%' } },
  ] as const)(
    'keeps columns with a percentage $name in a box as wide as its content',
    ({ style }) =>
      Effect.gen(function* () {
        const column = (rows: number, top: number) =>
          drawnIn({ size: [200, 200] }, (h) => [
            h.view.style({ height: top }),
            h.view
              .style({ alignSelf: 'center' })
              .children(
                ...Array.from({ length: rows }, () =>
                  h.view
                    .style(rowStyle)
                    .children(
                      h.text.style(style).children(words(8)),
                      h.text.style(style).children(words(8)),
                    ),
                ),
              ),
          ]);
        const whole = yield* column(1, 0);
        const cut = yield* column(5, 70);
        const lefts = (text: typeof whole.text) => [...new Set(text.map(([left]) => left))];
        assert.deepStrictEqual(lefts(cut.text), lefts(whole.text));
        assert.strictEqual(cut.text.length, whole.text.length * 5);
      }),
  );

  it.effect(
    'moves a column with a break, and those after it, to the next page in their places',
    () =>
      Effect.gen(function* () {
        const { boxes, pages } = yield* drawnIn({ size: [200, 200] }, (h) => {
          const column = h.view.style({ width: 40, height: 30, ...red });
          return [
            h.view.style({ height: 140 }),
            h.view.style(rowStyle).children(column, column.props({ break: true }), column),
          ];
        });
        assert.deepStrictEqual(boxes, ['0 0 40 20', '0 0 40 10', '40 0 40 30', '80 0 40 30']);
        assert.strictEqual(pages, 2);
      }),
  );

  it.effect.each([
    { name: 'negative margins', count: 9, style: { width: 44, marginLeft: -6 } },
    { name: 'negative end margins', count: 28, style: { width: 30, marginRight: -6 } },
    { name: 'offsets', count: 8, style: { width: 44, left: -20 } },
    { name: 'wide margins', count: 9, style: { width: 40, marginLeft: 45, marginRight: 20 } },
  ] as const)('keeps the lines of a wrapping row whose items have $name', ({ count, style }) =>
    Effect.gen(function* () {
      const drawn = (height: number) =>
        drawnIn({ size: [200, height] }, (h) => [
          h.view.style({ height: 120 }),
          h.view
            .style({ ...rowStyle, flexWrap: 'wrap' })
            .children(
              ...Array.from({ length: count }, () =>
                h.view.style({ height: 22, ...style }).children(h.text.children('word')),
              ),
            ),
        ]);
      const cut = yield* drawn(200);
      const whole = yield* drawn(2000);
      assert.deepStrictEqual(
        cut.text.filter(([, bottom]) => bottom <= 180).map(([left]) => left),
        whole.text.map(([left]) => left),
      );
    }),
  );

  it.effect.each(['flex-start', 'space-between'] as const)(
    'keeps the columns of a page that is a row in place, justified by %s',
    (justifyContent) =>
      Effect.gen(function* () {
        const { text } = yield* render((h) =>
          h.document.children(
            h.page
              .props({ size: [200, 200] })
              .style({
                ...rowStyle,
                alignItems: 'flex-start',
                justifyContent,
                padding: 20,
                fontSize: 10,
                lineHeight: 1,
              })
              .children(
                h.view.style({ width: 50 }).children(h.text.children('side')),
                h.view.style({ width: 40 }).children(h.text.children(words(30))),
              ),
          ),
        ).pipe(Effect.map((pdf) => ({ text: textStarts(pdf) })));
        const main = justifyContent === 'flex-start' ? 70 : 140;
        assert.deepStrictEqual(
          text.map(([left]) => left).filter((left) => left !== main),
          [20],
        );
        assert.strictEqual(text.length, 31);
      }),
  );

  it.effect("doesn't cut what can't wrap after its row moves to the next page", () =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 120 }),
        h.view.style({ ...rowStyle, flexWrap: 'wrap', alignItems: 'center' }).children(
          h.view.style({ width: 160 }).children(h.text.children('word')),
          h.view
            .props({ wrap: false })
            .style({ width: 50, ...red })
            .children(h.text.children(words(10))),
          h.view.style({ width: 40 }).children(h.text.children(words(32))),
          h.view.props({ wrap: false }).style({ width: 30, height: 50, alignSelf: 'flex-start' }),
        ),
      ]);
      assert.deepStrictEqual(
        boxes.map((box) => box.split(' ').slice(2)),
        [['50', '50']],
      );
    }),
  );

  it.effect('starts a column on the page its first child breaks to', () =>
    Effect.gen(function* () {
      const { pages, text } = yield* drawnIn({ size: [200, 200] }, (h) => {
        const lines = Array.from({ length: 20 }, () => h.text.children('word'));
        return [
          h.view.style({ height: 60 }),
          h.view
            .style(rowStyle)
            .children(
              h.view
                .style({ width: 60 })
                .children(h.view.props({ break: true }).children(...lines)),
              h.view.style({ width: 60 }).children(...lines),
            ),
        ];
      });
      assert.strictEqual(pages, 3);
      assert.strictEqual(text.length, 40);
    }),
  );

  it.effect.each([{ display: 'none' }, { display: 'none', float: 'left' }] as const)(
    'splits a row beside a column with only hidden content %o',
    (hidden) =>
      Effect.gen(function* () {
        const { textByPage } = yield* drawnIn({ size: [200, 200] }, (h) => [
          h.view.style({ height: 100 }),
          h.view
            .style(rowStyle)
            .children(
              h.view.style({ width: 40 }).children(h.view.style(hidden)),
              h.view.style(hidden),
              h.view.children(...Array.from({ length: 10 }, () => h.text.children('word'))),
            ),
        ]);
        assert.deepStrictEqual(
          textByPage.map((starts) => starts.length).filter((count) => count > 0),
          [6, 4],
        );
      }),
  );

  it.effect.each(['relative', 'absolute'] as const)(
    'keeps the background of a column holding a box too tall for a page (%s)',
    (position) =>
      Effect.gen(function* () {
        const { layers } = yield* drawnIn({ size: [200, 200] }, (h) => [
          h.view
            .style(rowStyle)
            .children(
              h.view
                .style({ width: 70, ...red })
                .children(
                  h.text.children('word'),
                  h.view.children(
                    h.view.props({ wrap: false }).style({ position, width: 60, height: 170 }),
                  ),
                ),
              h.view.children(...Array.from({ length: 30 }, () => h.text.children('word'))),
            ),
        ]);
        const areas = layers.flatMap((layer) => layer.areas);
        assert.strictEqual(areas.length, layers.filter(({ starts }) => starts.length > 0).length);
        assert.deepStrictEqual(
          areas.slice(0, 1).map(({ top, bottom }) => [top, bottom]),
          [[20, 180]],
        );
      }),
  );

  it.effect.each(['relative', 'absolute'] as const)(
    'adds no empty page after a row ending with a box too tall for a page (%s)',
    (position) =>
      Effect.gen(function* () {
        const { pages, boxesByPage } = yield* drawnIn({ size: [200, 200] }, (h) => {
          const lines = (count: number) =>
            Array.from({ length: count }, () => h.text.children('word'));
          return [
            h.view
              .style(rowStyle)
              .children(
                h.view
                  .style({ width: 70, ...red })
                  .children(
                    ...lines(16),
                    h.view.props({ wrap: false }).style({ position, width: 60, height: 170 }),
                  ),
                h.view.style({ width: 70, ...blue }).children(...lines(20)),
                h.view.style({ position: 'absolute', top: 0, bottom: 0, width: 5, ...red }),
              ),
          ];
        });
        assert.strictEqual(pages, 2);
        assert.deepStrictEqual(
          boxesByPage.map((boxes) => boxes.length),
          [3, 3],
        );
      }),
  );

  it.effect('starts a column on the page its place falls on', () =>
    Effect.gen(function* () {
      const { layers, text } = yield* drawnIn({ size: [200, 200] }, (h) => {
        const lines = (count: number) =>
          Array.from({ length: count }, () => h.text.children('word'));
        return [
          h.view
            .style({ ...rowStyle, alignItems: 'flex-end' })
            .children(
              h.view
                .style({ width: 60, padding: 10 })
                .children(h.view.props({ wrap: false }).style({ height: 155 }), ...lines(20)),
              h.view.style({ width: 60, ...red }).children(...lines(19)),
            ),
        ];
      });
      assert.strictEqual(text.length, 39);
      assert.deepStrictEqual(
        layers.map(({ areas }) => areas.map(({ top, bottom }) => bottom - top)).slice(0, 3),
        [[], [135], [60]],
      );
      assert.isTrue(text.every(([, bottom]) => bottom > 20 && bottom <= 180));
    }),
  );

  it.effect.each([
    { alignItems: 'flex-end', top: 20 },
    { alignItems: 'center', top: 70 },
  ] as const)(
    'keeps an unsplittable box whole beside a column that starts with a break %o',
    ({ alignItems, top }) =>
      Effect.gen(function* () {
        const { layers } = yield* drawnIn({ size: [240, 240] }, (h) => [
          h.view
            .style({ ...rowStyle, alignItems })
            .children(
              h.view
                .style({ width: 80 })
                .children(
                  h.text.props({ break: true }).children('word'),
                  ...Array.from({ length: alignItems === 'center' ? 35 : 22 }, () =>
                    h.text.children('word'),
                  ),
                ),
              h.view.props({ wrap: false }).style({ width: 80, height: 60, ...red }),
            ),
        ]);
        assert.deepStrictEqual(
          layers.flatMap(({ areas }) => areas.map((area) => [area.top, area.bottom])),
          [[top, top + 60]],
        );
      }),
  );

  it.effect('moves a low column on when its first line does not fit beside a tall one', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ ...rowStyle, alignItems: 'flex-end' })
          .children(
            h.text.style({ width: 40 }).children('word'),
            h.view
              .style({ width: 40 })
              .children(
                h.view
                  .props({ wrap: false })
                  .style({ float: 'left', width: 15, height: 52, marginTop: 110 }),
                h.text.style({ paddingTop: 5 }).children(words(16)),
              ),
          ),
      ]);
      assert.deepStrictEqual(
        text.filter(([left]) => left === 20),
        [[20, 29]],
      );
    }),
  );

  it.effect('lines columns up by their baselines past a hidden element', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ ...rowStyle, alignItems: 'baseline' })
          .children(
            h.text.style({ width: 80 }).children('word'),
            h.view
              .style({ width: 80 })
              .children(
                h.text.style({ display: 'none' }).children('word'),
                h.text.children('word'),
              ),
          ),
      ]);
      assert.deepStrictEqual(text, [
        [20, 29],
        [100, 29],
      ]);
    }),
  );

  it.effect('continues a stretched text cell beside a longer one', () =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style(rowStyle)
          .children(
            h.text.style({ width: 60, ...red }).children('word'),
            h.view
              .style({ width: 60 })
              .children(...Array.from({ length: 32 }, () => h.text.children('word'))),
          ),
      ]);
      assert.deepStrictEqual(boxes, ['0 0 60 160', '0 0 60 160']);
    }),
  );

  it.effect.each([
    { name: 'a height', style: { height: 200 } },
    { name: 'a minHeight', style: { minHeight: 200 } },
  ] as const)('keeps the size of a row with $name when a column ends early', ({ style }) =>
    Effect.gen(function* () {
      const { pages, text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ ...rowStyle, alignItems: 'flex-start', ...style })
          .children(
            h.view.style({ width: 60 }).children(h.text.children('word')),
            h.view
              .style({ width: 60 })
              .children(
                ...Array.from({ length: 5 }, () =>
                  h.view
                    .props({ wrap: false })
                    .style({ height: 40 })
                    .children(h.text.children('word')),
                ),
              ),
          ),
        h.text.children('word'),
      ]);
      assert.strictEqual(pages, 2);
      assert.deepStrictEqual(text.at(-1), [20, 69]);
    }),
  );
});
