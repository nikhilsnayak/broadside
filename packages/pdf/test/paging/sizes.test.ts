import type { Pdf } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';

import { blue, drawnIn, red, rowStyle, words } from '../utils/drawn.ts';

describe('sizes and spacing across pages', () => {
  it.effect('measures percentages and offsets from the whole view', () =>
    Effect.gen(function* () {
      const inside = (height: number, ...styles: ReadonlyArray<Pdf.Style>) =>
        drawnIn({ size: [200, 200] }, (h) => [
          h.view
            .style({ height })
            .children(
              ...styles.map((style) =>
                h.view.props({ wrap: style.top === undefined }).style(style),
              ),
            ),
        ]).pipe(Effect.map(({ boxes }) => boxes));
      const minimum = yield* inside(400, { minHeight: '75%', ...red });
      const maximum = yield* inside(400, { height: 390, maxHeight: '60%', ...red });
      const moved = yield* inside(300, { height: 160 }, { height: '40%', ...red });
      const absolute = yield* inside(
        300,
        { position: 'absolute', top: 180, width: 10, height: 10, ...red },
        { position: 'absolute', bottom: 180, width: 10, height: 10, ...blue },
      );
      assert.deepStrictEqual(minimum, ['0 0 160 160', '0 0 160 140']);
      assert.deepStrictEqual(maximum, ['0 0 160 160', '0 0 160 80']);
      assert.deepStrictEqual(moved, ['0 0 160 120']);
      assert.deepStrictEqual(absolute, ['0 110 10 10', '0 20 10 10']);
    }),
  );

  it.effect('spreads a height, minHeight or height of a text over its pages', () =>
    Effect.gen(function* () {
      const tall: ReadonlyArray<(h: Pdf.H<never>) => Pdf.NoTextInput<never>> = [
        (h) => h.view.style({ height: 50, ...red }),
        (h) => h.view.style({ minHeight: 50, ...red }),
        (h) => h.text.style({ height: 50, ...red }).children('word'),
      ];
      for (const element of tall) {
        const { boxes } = yield* drawnIn({ size: [200, 100] }, (h) => [
          h.view.style({ height: 40, ...blue }),
          element(h),
          h.view.style({ height: 5, ...blue }),
        ]);
        assert.deepStrictEqual(boxes, [
          '20 20 160 40',
          '20 60 160 20',
          '20 20 160 30',
          '20 50 160 5',
        ]);
      }
    }),
  );

  it.effect('ignores a bottom margin that does not fit', () =>
    Effect.gen(function* () {
      const { pages } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 10 }),
        h.view.style({ height: 150, marginBottom: 12 }),
      ]);
      assert.strictEqual(pages, 1);
    }),
  );

  it.effect('cuts the bottom margin of a box, not the box', () =>
    Effect.gen(function* () {
      const { boxes, text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 130 }),
        h.view.children(
          h.text.style({ padding: 4, marginBottom: 16, ...red }).children('word'),
          h.text.children('word'),
        ),
      ]);
      assert.deepStrictEqual(boxes, ['0 0 160 18']);
      assert.deepStrictEqual(text, [
        [24, 163],
        [20, 29],
      ]);
    }),
  );

  it.effect.each([
    { name: 'maxWidth', style: { width: 300, maxWidth: '50%' } },
    { name: 'minWidth', style: { width: 10, minWidth: '50%' } },
  ] as const)('keeps a percentage $name in a column cut by the page end', ({ style }) =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn({ size: [300, 300] }, (h) => [
        h.view
          .style(rowStyle)
          .children(
            h.view
              .style({ flex: 1 })
              .children(
                h.view.style({ ...style, height: 20, ...red }),
                h.view.style({ height: 300 }),
              ),
          ),
      ]);
      assert.deepStrictEqual(boxes, ['0 0 130 20']);
    }),
  );

  it.effect('shares the height an aspect ratio gives between pages', () =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 130 }),
        h.view.style({ width: 100, aspectRatio: 1, ...red }).children(h.text.children('word')),
      ]);
      assert.deepStrictEqual(boxes, ['20 150 100 30', '20 20 100 70']);
    }),
  );

  it.effect.each([
    { name: 'height', spacer: 110, style: { height: 80 } },
    { name: 'aspectRatio', spacer: 110, style: { aspectRatio: 2 } },
    { name: 'height in a row', spacer: 110, style: { ...rowStyle, height: 80 } },
  ] as const)('makes room for what moves early out of a box with a $name', ({ spacer, style }) =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: spacer }),
        h.view
          .style(style)
          .children(
            h.view.children(
              h.text.children('word'),
              h.view
                .props({ wrap: false })
                .children(...Array.from({ length: 6 }, () => h.text.children('word'))),
            ),
          ),
        h.text.children('word'),
      ]);
      const bottoms = text.map(([, bottom]) => bottom);
      assert.deepStrictEqual(bottoms.slice(0, 7), [139, 29, 39, 49, 59, 69, 79]);
      assert.isAtLeast(bottoms[7] ?? 0, 89);
    }),
  );

  it.effect('splits a view that holds only hidden content', () =>
    Effect.gen(function* () {
      const { layers, text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ height: 300, ...red })
          .children(h.view.style({ display: 'none' }).children(h.text.children('word'))),
        h.text.children('word'),
      ]);
      assert.deepStrictEqual(
        layers.flatMap(({ areas }, page) => areas.map(({ top, bottom }) => [page, top, bottom])),
        [
          [0, 20, 180],
          [1, 20, 160],
        ],
      );
      assert.deepStrictEqual(text, [[20, 169]]);
    }),
  );

  it.effect.each([
    [{ borderBottomWidth: 3, borderBottomColor: 'red', borderBottomStyle: 'solid' }, 2],
    [{ padding: 10, ...red }, 2],
    [{ width: 60, aspectRatio: 1, ...red }, 2],
    [{}, 2],
    [{ display: 'none', padding: 10, ...red }, 1],
  ] as const)('gives an empty box %o after a box too tall for a page its place', ([style, count]) =>
    Effect.gen(function* () {
      const { pages } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.children(
          h.view.props({ wrap: false }).style({ width: 60, height: 170 }),
          h.view.style(style),
        ),
      ]);
      assert.strictEqual(pages, count);
    }),
  );

  it.effect.each([
    { justifyContent: 'flex-start', first: 0 },
    { justifyContent: 'flex-end', first: 80 },
    { justifyContent: 'center', first: 40 },
    { justifyContent: 'space-around', first: 20 },
  ] as const)(
    'keeps the lines of a cut view in place with justifyContent $justifyContent',
    ({ justifyContent, first }) =>
      Effect.gen(function* () {
        const drawn = (height: number | undefined) =>
          drawnIn({ size: [200, 200] }, (h) => [
            h.view
              .style({ height, justifyContent })
              .children(
                h.text.children(words(60)),
                h.text.props({ orphans: 4, widows: 4 }).children(words(40)),
              ),
          ]);
        const content = yield* drawn(undefined);
        const fixed = yield* drawn(250);
        const starts = [content, fixed].map(({ textByPage }) =>
          textByPage.map((lines) => lines[0]?.[1]),
        );
        assert.deepStrictEqual(starts, [
          [29, 29],
          [29 + first, 29],
        ]);
      }),
  );

  it.effect.each<Pdf.Style>([
    { justifyContent: 'center', height: 500 },
    { justifyContent: 'flex-end', minHeight: 300 },
    { paddingTop: 240 },
  ])('starts texts on the next page when a box begins with more space than a page %o', (style) =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style(style).children(h.text.children('word'), h.text.children('word')),
      ]);
      assert.deepStrictEqual(text, [
        [20, 29],
        [20, 39],
      ]);
    }),
  );

  it.effect('keeps the end of the last section on the page when sections share the height', () =>
    Effect.gen(function* () {
      const { textByPage } = yield* drawnIn({ size: [240, 200] }, (h) => [
        h.view.style({ flex: 1 }).children(h.text.children(words(180))),
        h.view.style({ flex: 1 }).children(h.text.children(words(64))),
      ]);
      const bottoms = textByPage.map((starts) => Math.max(...starts.map(([, y]) => y ?? 0)));
      assert.strictEqual(textByPage.length, 2);
      assert.isAtMost(Math.max(...bottoms), 180);
    }),
  );

  it.effect('ends the rest of a space-between box at its bottom', () =>
    Effect.gen(function* () {
      const { textByPage } = yield* drawnIn({ size: [240, 200] }, (h) => [
        h.view.style({ height: 20 }),
        h.view
          .style({ height: 300, justifyContent: 'space-between' })
          .children(
            h.text.children('word'),
            h.text.children(words(24)),
            h.text.children('word'),
            h.text.children('word'),
          ),
      ]);
      assert.deepStrictEqual(textByPage[1], [
        [20, 29],
        [20, 179],
      ]);
    }),
  );

  it.effect('keeps the size of a box with an aspectRatio when a row is cut', () =>
    Effect.gen(function* () {
      const { pages } = yield* drawnIn(
        { size: [240, 150] },
        (h) => [
          h.view
            .style({ flexDirection: 'row', flexShrink: 0, borderWidth: 3 })
            .children(
              h.text.props({ render: () => 'word' }),
              h.text.style({ width: '42%' }).children('word'),
            ),
          h.view
            .style({ flexShrink: 0, marginTop: 19, aspectRatio: 1 })
            .children(
              h.view.props({ break: true }).children(h.text.children('word')),
              h.view
                .style({ aspectRatio: 1 })
                .children(
                  h.view
                    .style({ padding: 3 })
                    .children(
                      h.text.children('word'),
                      h.text.style({ minHeight: 62 }).props({ render: () => 'word' }),
                      h.text.style({ marginTop: '5%' }).children('word'),
                    ),
                ),
            ),
        ],
        { flexDirection: 'row' },
      );
      assert.isAtMost(pages, 3);
    }),
  );

  it.effect('measures a percentage rowGap from the whole view on each page', () =>
    Effect.gen(function* () {
      const { textByPage } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ height: 300, rowGap: '10%' })
          .children(...Array.from({ length: 7 }, () => h.text.children('word'))),
      ]);
      assert.deepStrictEqual(
        textByPage[0]?.map(([, bottom]) => bottom),
        [29, 69, 109, 149],
      );
    }),
  );

  it.effect('makes room for a percentage minHeight', () =>
    Effect.gen(function* () {
      const onPage = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ minHeight: '50%', ...red }),
        h.view.style({ height: 100, ...blue }),
      ]);
      assert.deepStrictEqual(onPage.boxes, ['20 20 160 80', '20 100 160 80', '20 20 160 20']);
    }),
  );
});
