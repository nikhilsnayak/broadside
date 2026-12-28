import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';

import { blue, drawnIn, red, rowStyle, words } from '../utils/drawn.ts';

describe('absolute boxes across pages', () => {
  it.effect('puts absolute boxes on the page their place falls on', () =>
    Effect.gen(function* () {
      const alone = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ height: 300 })
          .children(
            h.view.style({ position: 'absolute', bottom: 10, width: 20, height: 10, ...red }),
          ),
      ]);
      const beforeText = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ height: 300 })
          .children(
            h.view
              .props({ wrap: false })
              .style({ position: 'absolute', top: 150, width: 20, height: 30, ...red }),
            h.text.children('word'),
          ),
      ]);
      const inWrappedRow = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ ...rowStyle, flexWrap: 'wrap' })
          .children(
            h.view.style({ width: 160, height: 20 }),
            h.view.style({ position: 'absolute', bottom: 0, width: 20, height: 10, ...red }),
            h.view.style({ width: 160, height: 200, ...blue }),
          ),
      ]);
      assert.deepStrictEqual(alone.boxes, ['0 120 20 10']);
      assert.strictEqual(alone.pages, 2);
      assert.deepStrictEqual(beforeText.boxes, ['0 0 20 30']);
      assert.deepStrictEqual(beforeText.text, [[20, 29]]);
      assert.deepStrictEqual(
        inWrappedRow.boxes.map((box) => box.split(' ').map(Number).map(Math.round)),
        [
          [0, 20, 160, 140],
          [0, 50, 20, 10],
          [0, 0, 160, 60],
        ],
      );
    }),
  );

  it.effect('moves an absolutely positioned badge with its row', () =>
    Effect.gen(function* () {
      const { pages, boxes, text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 130 }),
        h.view
          .style({ ...rowStyle, ...red })
          .children(
            h.view.style({ width: 40, height: 50 }).props({ wrap: false }),
            h.text.children('word'),
            h.text.style({ position: 'absolute', top: 0, right: 0 }).children('word'),
          ),
      ]);
      assert.strictEqual(pages, 2);
      assert.deepStrictEqual(boxes, ['20 20 160 50']);
      assert.strictEqual(text.length, 2);
      assert.isTrue(text.every(([, top]) => top === 29));
    }),
  );

  it.effect('keeps a stripe from top to bottom of its view on every page', () =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn({ size: [300, 300] }, (h) => [
        h.view.style({ height: 160 }),
        h.view.children(
          h.view.style({ position: 'absolute', top: 0, bottom: 0, left: 0, width: 4, ...red }),
          h.view.style({ height: 200 }),
        ),
      ]);
      assert.deepStrictEqual(boxes, ['0 0 4 100', '0 0 4 100']);
    }),
  );

  it.effect.each([{ position: 'absolute', top: 100, right: 0 }, { float: 'right' }] as const)(
    'keeps a box as wide as its content on its side with %o',
    (style) =>
      Effect.gen(function* () {
        const { pages, text } = yield* drawnIn({ size: [200, 200] }, (h) => [
          h.view
            .style({ height: 300 })
            .children(
              h.view
                .style(style)
                .children(
                  h.text.children(words(3)),
                  ...Array.from({ length: 18 }, () => h.text.children('word')),
                ),
            ),
        ]);
        assert.strictEqual(pages, 2);
        assert.strictEqual(new Set(text.map(([left]) => left)).size, 1);
      }),
  );

  it.effect('keeps an absolute footer below content that moves early', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => {
        const block = h.view
          .props({ wrap: false })
          .children(...Array.from({ length: 4 }, () => h.text.children('word')));
        return [
          h.view.style({ height: 70 }),
          h.view
            .style({ paddingBottom: 12 })
            .children(
              block,
              block,
              block,
              block,
              h.text.style({ position: 'absolute', bottom: 0, left: 0 }).children('word'),
            ),
        ];
      });
      const [lastLine, footer] = text.slice(-2).map(([, bottom]) => bottom);
      assert.deepStrictEqual([lastLine, footer], [99, 111]);
    }),
  );

  it.effect('keeps an absolute footer inside a row whose columns move by different amounts', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => {
        const lines = (count: number) =>
          Array.from({ length: count }, () => h.text.children('word'));
        return [
          h.view
            .style({ ...rowStyle, paddingBottom: 12 })
            .children(
              h.view
                .style({ width: 60 })
                .children(...lines(12), h.view.props({ wrap: false }).children(...lines(5))),
              h.view.style({ width: 60 }).children(...lines(18)),
              h.text.style({ position: 'absolute', bottom: 0, left: 0 }).children('word'),
            ),
          h.text.children('word'),
        ];
      });
      assert.deepStrictEqual(text.slice(-2), [
        [20, 81],
        [20, 91],
      ]);
    }),
  );

  it.effect.each([
    { justifyContent: 'center', blocks: 9 },
    { justifyContent: 'flex-end', blocks: 5 },
  ] as const)(
    'draws text at the $justifyContent of a box stretched over a cut view',
    ({ justifyContent, blocks }) =>
      Effect.gen(function* () {
        const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
          h.view.children(
            h.view
              .style({ position: 'absolute', top: 0, bottom: 0, left: 100, justifyContent })
              .children(h.text.children('word')),
            ...Array.from({ length: blocks }, () =>
              h.view.props({ wrap: false }).style({ height: 50 }).children(h.text.children('word')),
            ),
          ),
        ]);
        assert.strictEqual(text.length, blocks + 1);
        const overlay = text.filter(([left]) => left === 120);
        assert.strictEqual(overlay.length, 1);
        assert.isTrue(overlay.every(([, bottom]) => bottom <= 180));
      }),
  );

  it.effect.each([
    { name: 'top and height: 100%', style: { top: 0, height: '100%' }, expected: 100 },
    { name: 'bottom and height: 100%', style: { bottom: 0, height: '100%' }, expected: 100 },
    { name: 'height: 100% alone', style: { height: '100%' }, expected: 100 },
    { name: 'top and bottom', style: { top: 0, bottom: 0 }, expected: 100 },
    { name: 'top and height: 50%', style: { top: 0, height: '50%' }, expected: 80 },
  ] as const)('ends a box that moves whole with its parent: $name', ({ style, expected }) =>
    Effect.gen(function* () {
      const { boxes, pages, text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 100 }),
        h.view.children(
          h.view
            .props({ wrap: false })
            .style({ position: 'absolute', left: 0, width: 20, ...style, ...red }),
          ...Array.from({ length: 16 }, () => h.text.children('word')),
        ),
      ]);
      assert.strictEqual(pages, 2);
      assert.strictEqual(text.length, 16);
      assert.deepStrictEqual(boxes, [`0 0 20 ${expected}`]);
    }),
  );

  it.effect('uses up the top margin of an absolute box at a page end', () =>
    Effect.gen(function* () {
      const { layers } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 120 }),
        h.view.children(
          h.view.style({ position: 'absolute', marginTop: 50, width: 40, height: 40, ...red }),
          h.text.props({ orphans: 1, widows: 1 }).children(words(60)),
        ),
      ]);
      assert.deepStrictEqual(
        layers.flatMap(({ areas }) => areas.map(({ top, bottom }) => [top, bottom])),
        [[30, 70]],
      );
    }),
  );

  it.effect('draws an absolute box taller than a page where it starts', () =>
    Effect.gen(function* () {
      const { layers } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ paddingLeft: 70 })
          .children(
            h.view
              .props({ wrap: false })
              .style({ position: 'absolute', top: 0, left: 0, width: 60, height: 170, ...red }),
            h.text.children(words(150)),
          ),
      ]);
      assert.deepStrictEqual(
        layers.flatMap(({ areas }, page) => areas.map(({ top, bottom }) => [page, top, bottom])),
        [[0, 20, 190]],
      );
    }),
  );

  it.effect('stretches an absolute bar beside content that moves early', () =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 100 }),
        h.view.children(
          h.view.style({ position: 'absolute', top: 0, bottom: 0, left: 0, width: 6, ...red }),
          ...Array.from({ length: 7 }, () => h.view.props({ wrap: false }).style({ height: 70 })),
        ),
      ]);
      assert.deepStrictEqual(
        boxes.map((box) => Math.round(Number(box.split(' ')[3]))),
        [160, 160, 160, 70],
      );
    }),
  );

  it.effect('continues an absolute text at the top of the next page', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 70 }),
        h.view.children(
          ...Array.from({ length: 4 }, () => h.view.props({ wrap: false }).style({ height: 40 })),
          h.text
            .props({ orphans: 1, widows: 1 })
            .style({ position: 'absolute', top: 60, left: 100, width: 25 })
            .children(words(5)),
        ),
      ]);
      assert.deepStrictEqual(
        text.map(([, bottom]) => bottom),
        [159, 169, 179, 29, 39],
      );
    }),
  );

  it.effect.each(['center', 'flex-end', 'space-around'] as const)(
    'keeps an absolute box a row places by %s where it was',
    (justifyContent) =>
      Effect.gen(function* () {
        const lefts = (height: number) =>
          drawnIn({ size: [200, height] }, (h) => [
            h.view.style({ height: 100 }),
            h.view
              .style({ ...rowStyle, justifyContent })
              .children(
                h.view.style({ position: 'absolute', top: 0 }).children(h.text.children('word')),
                h.view
                  .style({ width: 60 })
                  .children(...Array.from({ length: 12 }, () => h.text.children('word'))),
              ),
          ]).pipe(Effect.map(({ text }) => text.map(([left]) => left)));
        const cut = yield* lefts(200);
        const whole = yield* lefts(2000);
        assert.deepStrictEqual(cut, whole);
      }),
  );

  it.effect('sizes an absolute text in a row by its words', () =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ ...rowStyle, height: 30 })
          .children(h.text.style({ position: 'absolute', left: 0, ...red }).children(words(2))),
      ]);
      assert.deepStrictEqual(boxes, ['0 0 45.919998 10']);
    }),
  );
});
