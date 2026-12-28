import type { Pdf } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';

import { AssetsLayer, img } from '../utils/assets.ts';
import { drawnIn, red, rowStyle, words } from '../utils/drawn.ts';
import { loremTimes } from '../utils/lorem.ts';
import { filledBoxes, mediaBoxes, pageCount } from '../utils/read.ts';
import { render, renderInSmallPage } from '../utils/render.ts';

describe('floats across pages', () => {
  it.effect('makes room for text around a float on a page that never splits', () =>
    Effect.gen(function* () {
      const pageOf = (props: Pdf.PageProps) =>
        render((h) =>
          h.document.children(
            h.page
              .props(props)
              .children(
                h.view.style({ float: 'left', width: 60, height: 150 }),
                h.text.style({ fontSize: 10 }).children(loremTimes(4)),
                h.view.style({ height: 40, backgroundColor: 'red' }),
              ),
          ),
        );
      const split = yield* pageOf({ size: [200, 500] });
      const whole = yield* pageOf({ size: [200, 500], wrap: false });
      const grown = yield* pageOf({ size: [200] });
      assert.deepStrictEqual(filledBoxes(split), ['0 242 200 40']);
      assert.deepStrictEqual(filledBoxes(whole), filledBoxes(split));
      assert.deepStrictEqual(filledBoxes(grown), filledBoxes(split));
      assert.deepStrictEqual(mediaBoxes(grown), ['0 0 200 282']);
    }),
  );

  it.effect('makes room for a text that grows beside a float by as much as its border', () =>
    Effect.gen(function* () {
      const pdf = yield* render((h) =>
        h.document.children(
          h.page
            .props({ size: [200] })
            .style({ fontSize: 10, lineHeight: 1 })
            .children(
              h.view.style({ float: 'left', width: 100, height: 20 }),
              h.text.style({ borderWidth: 5 }).children('Lorem ipsum dolor sit amet'),
              h.view.style({ height: 40, backgroundColor: 'red' }),
            ),
        ),
      );
      assert.include(filledBoxes(pdf), '0 30 200 40');
    }),
  );

  it.effect('makes room for a text of automatic height beside a float', () =>
    Effect.gen(function* () {
      const boxBelow = (style: Pdf.Style) =>
        render((h) =>
          h.document.children(
            h.page
              .props({ size: [200] })
              .style({ fontSize: 10 })
              .children(
                h.view.style({ float: 'left', width: 60, height: 150 }),
                h.text.style(style).children(loremTimes(2)),
                h.view.style({ height: 40, backgroundColor: 'red' }),
              ),
          ),
        ).pipe(Effect.map(filledBoxes));
      const automatic = yield* boxBelow({ height: 'auto' });
      const unset = yield* boxBelow({});
      assert.deepStrictEqual(automatic, unset);
    }),
  );

  it.effect('keeps the width of a text it lays out again beside a float', () =>
    Effect.gen(function* () {
      const pdf = yield* render((h) =>
        h.document.children(
          h.page
            .props({ size: [200] })
            .style({ fontSize: 10, lineHeight: 1 })
            .children(
              h.view.style({ float: 'left', width: 60, height: 150 }),
              h.text
                .style({ alignSelf: 'flex-start' })
                .children('one two three four five six seven eight nine ten'),
              h.view.style({ height: 40, backgroundColor: 'red' }),
            ),
        ),
      );
      assert.deepStrictEqual(filledBoxes(pdf), ['0 20 200 40']);
    }),
  );

  it.effect('splits a page by the height of its text beside a float', () =>
    Effect.gen(function* () {
      const pdf = yield* renderInSmallPage((h) =>
        h.view.children(
          h.view.style({ float: 'left', width: 60, height: 150 }),
          h.text.children(loremTimes(4)),
          h.view.style({ height: 40, backgroundColor: 'red' }),
        ),
      );
      assert.strictEqual(pageCount(pdf), 2);
      assert.deepStrictEqual(filledBoxes(pdf), ['0 55 160 40']);
    }),
  );

  it.effect('moves a card with a percentage height when its float does not fit', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [300, 300] }, (h) => [
        h.view.style({ height: 190 }),
        h.view.style(rowStyle).children(
          h.view
            .props({ wrap: false })
            .style({ width: 120, height: '100%' })
            .children(
              h.view.style({ float: 'left', width: 60, height: 80 }),
              h.text.children('Coach'),
            ),
          h.text.style({ flex: 1 }).children(words(60)),
        ),
      ]);
      assert.deepStrictEqual(text[0], [80, 29]);
    }),
  );

  it.effect('moves a whole text with the float it flows around', () =>
    Effect.gen(function* () {
      const { boxes, text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 130 }),
        h.view.children(
          h.view.props({ wrap: false }).style({ float: 'left', width: 60, height: 60, ...red }),
          h.text.children(words(45)),
        ),
      ]);
      const lefts = text.map(([left]) => left);
      assert.deepStrictEqual(boxes, ['0 0 60 60']);
      assert.deepStrictEqual(lefts.slice(0, 6), [80, 80, 80, 80, 80, 80]);
      assert.isTrue(lefts.slice(6).every((left) => left === 20));
    }),
  );

  it.effect.each([
    [{ top: 0, height: 30 }, 20, 50],
    [{ bottom: 0, height: 10 }, 60, 70],
    [{ top: 0, height: '50%' }, 20, 45],
    [{ top: 0, bottom: 0 }, 20, 70],
  ] as const)('sizes an absolute box %o beside a cleared float', ([style, top, bottom]) =>
    Effect.gen(function* () {
      const { layers } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.children(
          h.view.style({ float: 'left', width: 40, height: 40 }),
          h.text.children('word'),
          h.view.style({ clear: 'left' }).children(h.text.children('word')),
          h.view.style({ position: 'absolute', left: 100, width: 30, ...style, ...red }),
        ),
      ]);
      assert.deepStrictEqual(
        layers.flatMap(({ areas }) => areas.map((area) => [area.top, area.bottom])),
        [[top, bottom]],
      );
    }),
  );

  it.effect.each([
    { above: 0, float: 90 },
    { above: 120, float: 130 },
  ])('moves an image that clears a float to the next page in full size %o', ({ above, float }) =>
    Effect.gen(function* () {
      const drawn = (pageHeight: number) =>
        drawnIn({ size: [200, pageHeight] }, (h) => [
          h.view.style({ height: above }),
          h.view.children(
            h.view.style({ float: 'left', width: 40, height: float }),
            h.text.children('word'),
            img(h, 'rgb8.png', { width: 100, clear: 'both', ...red }),
          ),
        ]).pipe(
          Effect.map(({ layers }) =>
            layers.flatMap(({ areas }) =>
              areas.map(({ top, bottom }) => ({ top, height: Math.round(bottom - top) })),
            ),
          ),
        );
      const [cut, whole] = yield* Effect.all([drawn(200), drawn(500)], { concurrency: 1 });
      assert.deepStrictEqual(cut, [{ top: 20, height: whole[0]?.height }]);
      assert.deepStrictEqual(
        whole.map(({ top }) => top),
        [20 + above + float],
      );
    }).pipe(Effect.provide(AssetsLayer)),
  );

  it.effect.each([{}, { wrap: false }])(
    'wraps each text again when the text above it grows beside a float %o',
    (props) =>
      Effect.gen(function* () {
        const { text } = yield* drawnIn({ size: [240, 400], ...props }, (h) => [
          h.view.children(
            h.view.style({ float: 'left', width: 51, height: 82 }),
            h.view.style({ float: 'right', width: 68, height: 58, marginTop: 90 }),
            ...[13, 1, 36, 1].map((count) => h.text.children(words(count))),
          ),
        ]);
        assert.deepStrictEqual(
          text.map(([, bottom]) => bottom),
          Array.from({ length: 12 }, (_, index) => 29 + 10 * index),
        );
      }),
  );

  it.effect('wraps the rest of a text again beside a float that moved to its page', () =>
    Effect.gen(function* () {
      const { layers } = yield* drawnIn({ size: [240, 220] }, (h) => [
        h.view.style({ height: 130 }),
        h.view.children(
          h.view.style({ float: 'left', width: 62, height: 43 }),
          h.text.children(words(38)),
          h.view.props({ wrap: false }).style({ float: 'left', width: 48, height: 57, ...red }),
          h.text.children(words(34)),
        ),
      ]);
      const beside = layers.find(({ areas }) => areas.length > 0);
      assert.deepStrictEqual(
        beside?.areas.map(({ top, bottom }) => [top, bottom]),
        [[20, 77]],
      );
      assert.deepStrictEqual(
        beside?.starts.filter(([, bottom]) => bottom < 86).map(([left]) => left),
        [68, 68, 68, 68, 68, 68],
      );
    }),
  );

  it.effect.each([{ height: 300 }, { minHeight: 170 }, { borderBottomWidth: 160 }])(
    'draws a text beside a float once when its box goes on %o',
    (style) =>
      Effect.gen(function* () {
        const { pages, textByPage } = yield* drawnIn({ size: [200, 200] }, (h) => [
          h.view.children(
            h.view.style({ float: 'left', width: 40, height: 20 }),
            h.text.style(style).children('one two three'),
          ),
        ]);
        assert.strictEqual(pages, 2);
        assert.deepStrictEqual(textByPage.flat(), [[60, 29]]);
      }),
  );

  it.effect.each([
    { parent: { justifyContent: 'flex-end' }, float: {}, top: 10 },
    { parent: { justifyContent: 'center' }, float: {}, top: 15 },
    { parent: {}, float: { bottom: 0 }, top: 10 },
    { parent: {}, float: { height: '100%' }, top: 20 },
    { parent: { height: 60, justifyContent: 'flex-end' }, float: {}, top: 50 },
  ] as const)(
    'clears a float placed from the end of its parent once %o',
    ({ parent, float, top }) =>
      Effect.gen(function* () {
        const { pages, layers } = yield* drawnIn({ size: [200, 200] }, (h) => [
          h.view
            .style(parent)
            .children(
              h.view.style({ float: 'left', width: 40, height: 30, ...red, ...float }),
              h.text.children('one'),
              h.text.style({ clear: 'left' }).children('two'),
            ),
          h.text.children('after'),
        ]);
        const [page] = layers;
        const bottom = page?.areas[0]?.bottom ?? 0;
        assert.strictEqual(pages, 1);
        assert.strictEqual(page?.areas[0]?.top, top);
        assert.approximately(page?.starts[1]?.[1] ?? 0, bottom + 9, 0.1);
      }),
  );

  it.effect('wraps texts beside floats in a reversed column without overlap', () =>
    Effect.gen(function* () {
      const drawn = (pageHeight: number) =>
        drawnIn({ size: [200, pageHeight] }, (h) => [
          h.view
            .style({ flexDirection: 'column-reverse' })
            .children(
              h.view.style({ float: 'right', width: 31, height: 28 }),
              h.text.style({ width: 70 }).children(words(9)),
              h.text.style({ width: 70 }).children(words(31)),
              h.text.children(words(41)),
              h.view.style({ float: 'left', width: 39, height: 34 }),
              h.text.children(words(25)),
            ),
        ]);
      const { text } = yield* drawn(5000);
      const bottoms = text.map(([, bottom]) => bottom).toSorted((a, b) => a - b);
      assert.deepStrictEqual(
        bottoms,
        bottoms.map((_, index) => 29 + 10 * index),
      );
    }),
  );

  it.effect(
    'draws nothing past the page end when clear moves a tall row in a reversed column',
    () =>
      Effect.gen(function* () {
        const { text } = yield* drawnIn({ size: [240, 240] }, (h) => [
          h.view
            .style({ flexDirection: 'column-reverse' })
            .children(
              h.view.props({ wrap: false }).style({ float: 'left', width: 57, height: 38 }),
              h.view
                .style({ ...rowStyle, clear: 'both' })
                .children(h.text.style({ width: 70, height: 386 }).children('word')),
            ),
        ]);
        assert.strictEqual(text.length, 1);
        assert.isAtMost(text[0]?.[1] ?? Infinity, 220);
      }),
  );

  it.effect('moves a padded box whole when only its padding fits above a cleared text', () =>
    Effect.gen(function* () {
      const { boxesByPage } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 152 }),
        h.view
          .style({ paddingTop: 30, backgroundColor: 'blue' })
          .children(
            h.view.props({ wrap: false }).style({ float: 'left', width: 40, height: 31 }),
            h.text.children('word'),
            h.text.style({ clear: 'both' }).children('word'),
          ),
      ]);
      assert.deepStrictEqual(
        boxesByPage.map((boxes) => boxes.length),
        [1],
      );
    }),
  );

  it.effect('cuts a stretched float at the page end when clear makes room', () =>
    Effect.gen(function* () {
      const { textByPage } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ height: 300 })
          .children(
            h.view
              .style({ float: 'left', width: 40, height: '80%', justifyContent: 'flex-end' })
              .children(...Array.from({ length: 12 }, () => h.text.children('word'))),
            h.text.children(words(3)),
            h.text.style({ clear: 'left' }).children('word'),
          ),
      ]);
      assert.deepStrictEqual(
        textByPage.map((lines) => lines.length),
        [5, 9],
      );
      assert.isTrue(textByPage.flat().every(([, bottom]) => bottom <= 180));
    }),
  );

  it.effect.each<Pdf.Style>([{ height: '100%' }, { top: 0, bottom: 0 }])(
    'stops a stretched float from growing with a word too wide to fit beside it %o',
    (stretched) =>
      Effect.gen(function* () {
        const { text, boxesByPage } = yield* drawnIn({ size: [200, 200] }, (h) => [
          h.view.children(
            h.view.style({ float: 'left', width: 60, backgroundColor: 'red', ...stretched }),
            h.text.children('https://example.com/invoices/2026'),
          ),
        ]);
        assert.deepStrictEqual(text, [[20, 39]]);
        assert.strictEqual(boxesByPage.length, 1);
      }),
  );

  it.effect('keeps texts apart when a float moves with the height of the text beside it', () =>
    Effect.gen(function* () {
      const { textByPage } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ justifyContent: 'flex-end', height: 250 })
          .children(
            h.view.style({ float: 'right', width: 43, height: 90 }),
            h.text.children(words(16)),
            h.text.children(words(26)),
          ),
      ]);
      const second = textByPage[1] ?? [];
      assert.strictEqual(second.length, 8);
      assert.strictEqual(new Set(second.map(([, bottom]) => bottom)).size, 8);
    }),
  );

  it.effect('moves a float at the end of a tall box to the page where it fits', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 79 }),
        h.view
          .style({ justifyContent: 'flex-end', minHeight: 250 })
          .children(
            h.view.style({ float: 'left', width: 43 }).children(h.text.children('word')),
            h.text.children('word'),
            h.text.style({ marginTop: 'auto' }).children('word'),
          ),
      ]);
      assert.strictEqual(text.length, 3);
      assert.isTrue(text.every(([, bottom]) => bottom <= 180));
    }),
  );

  it.effect('makes a row grow below a float that hangs from its end', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style({ ...rowStyle, alignItems: 'flex-end' })
          .children(
            h.view.style({ float: 'left', width: 53, height: 20 }),
            h.text.style({ clear: 'both' }).children('word'),
            h.view.style({ width: 70 }).children(h.text.children(words(4))),
          ),
        h.text.children('after'),
      ]);
      assert.deepStrictEqual(
        text.map(([, bottom]) => bottom),
        [49, 39, 49, 59],
      );
    }),
  );

  it.effect('moves a text that clears a float in a reversed column to the next page', () =>
    Effect.gen(function* () {
      const { textByPage } = yield* drawnIn({ size: [200, 240] }, (h) => [
        h.view
          .style({ flexDirection: 'column-reverse' })
          .children(
            h.view.style({ float: 'right', width: 52, height: 21 }),
            h.text.style({ clear: 'both', width: 75 }).children(words(60)),
          ),
      ]);
      assert.deepStrictEqual(
        textByPage.map((lines) => lines.length),
        [20],
      );
      assert.isTrue(textByPage.flat().every(([, bottom]) => bottom <= 220));
    }),
  );

  it.effect.each(['text', 'render'] as const)(
    'keeps %s beside the second float when the first moves on',
    (kind) =>
      Effect.gen(function* () {
        const { textByPage } = yield* drawnIn({ size: [200, 200] }, (h) => {
          const float = h.view.style({ float: 'left', width: 40, height: 30 });
          return [
            h.view.style({ height: 110 }),
            h.view.children(
              float.style({ marginTop: 60 }),
              kind === 'render'
                ? h.text.props({ render: () => 'one two three' })
                : h.text.children('one two three'),
              float.props({ wrap: false }),
              h.view.style({ height: 80 }),
            ),
          ];
        });
        assert.deepStrictEqual(textByPage.flat(), [[60, 139]]);
      }),
  );

  it.effect('makes room below the lines of a row that clear a float', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 400] }, (h) => {
        const half = () => h.text.style({ width: '50%', clear: 'both' }).children('word');
        return [
          h.view
            .style({ ...rowStyle, flexWrap: 'wrap' })
            .children(
              h.view.style({ float: 'left', width: 40, height: 50 }),
              half(),
              half(),
              half(),
              half(),
            ),
          h.text.children('word'),
        ];
      });
      assert.deepStrictEqual(text, [
        [20, 79],
        [100, 79],
        [20, 89],
        [100, 89],
        [20, 99],
      ]);
    }),
  );

  it.effect('makes room in every parent for a box that clears a float', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.children(
          h.view.children(
            h.view.style({ float: 'left', width: 40, height: 100 }),
            h.view
              .style({ clear: 'left' })
              .children(...Array.from({ length: 10 }, () => h.text.children('word'))),
          ),
        ),
        h.text.style({ marginLeft: 50 }).children('word'),
      ]);
      assert.deepStrictEqual(text.slice(5), [
        [20, 179],
        [20, 29],
        [20, 39],
        [20, 49],
        [20, 59],
        [70, 69],
      ]);
    }),
  );

  it.effect.each([0, 100])(
    'keeps text beside a float that starts too low for any page, after %i points',
    (above) =>
      Effect.gen(function* () {
        const drawn = (pageHeight: number) =>
          drawnIn({ size: [200, pageHeight] }, (h) => [
            h.view.style({ height: above }),
            h.view
              .style({ paddingTop: 30 })
              .children(
                h.view
                  .props({ wrap: false })
                  .style({ float: 'left', width: 60, height: 150, ...red }),
                h.text.children(words(80)),
              ),
          ]);
        const { layers, letters } = yield* drawn(200);
        const whole = yield* drawn(2000);
        const float = layers.flatMap(({ areas, starts }) =>
          areas.map(({ top, bottom }) => ({ top, bottom, starts })),
        );
        assert.strictEqual(letters, whole.letters);
        assert.deepStrictEqual(
          float.map(({ top, bottom }) => [top, bottom]),
          [[50, 200]],
        );
        assert.isTrue(float.every(({ starts }) => starts.every(([left]) => left >= 80)));
      }),
  );

  it.effect.each([3, 14])(
    'keeps absolute boxes where they are when a sibling clears a float, with %i lines',
    (count) =>
      Effect.gen(function* () {
        const { text } = yield* drawnIn({ size: [200, 200] }, (h) => {
          const label = (style: Pdf.Style) =>
            h.text.style({ position: 'absolute', left: 100, ...style }).children('word');
          return [
            h.view.style({ height: 60 }),
            h.view.children(
              h.view.style({ float: 'left', width: 40, height: 40 }),
              h.text.children('word'),
              h.view.style({ clear: 'left' }).children(h.text.children('word')),
              label({ top: 10 }),
              ...Array.from({ length: count }, () => h.text.children('word')),
            ),
          ];
        });
        assert.deepStrictEqual(
          text.filter(([left]) => left === 120),
          [[120, 99]],
        );
      }),
  );

  it.effect('moves a float to the next page with the text beside it', () =>
    Effect.gen(function* () {
      const { boxes, text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 145 }),
        h.view.children(
          h.view.style({ float: 'left', width: 80, height: 40, ...red }),
          h.text.children(words(8)),
        ),
      ]);
      assert.deepStrictEqual(boxes, ['0 0 80 40']);
      assert.deepStrictEqual(text, [
        [100, 29],
        [100, 39],
        [100, 49],
      ]);
    }),
  );
});
