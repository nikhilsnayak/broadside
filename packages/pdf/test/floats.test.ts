import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';

import { drawnIn, words } from './utils/drawn.ts';
import { largePage, render } from './utils/render.ts';

const page = { size: [200, 400] } as const;
const red = { backgroundColor: 'red' } as const;

describe('floats', () => {
  it.effect('sit on their side, inside the padding, with the text after them beside them', () =>
    Effect.gen(function* () {
      const { boxes, text } = yield* drawnIn(page, (h) => [
        h.view.style({ float: 'left', width: 40, height: 20, marginRight: 5, ...red }),
        h.view.style({ float: 'right', width: 50, height: 20, ...red }),
        h.text.children(words(9)),
      ]);
      assert.deepStrictEqual(boxes, ['20 20 40 20', '130 20 50 20']);
      assert.deepStrictEqual(
        text.map(([left]) => left),
        [65, 65, 20],
      );
    }),
  );

  it.effect('sit on their side in a row', () =>
    Effect.gen(function* () {
      const float = { width: 40, height: 20, ...red } as const;
      const { boxes } = yield* drawnIn(page, (h) => [
        h.view
          .style({ flexDirection: 'row', height: 60 })
          .children(h.view.style({ float: 'right', ...float })),
        h.view
          .style({ flexDirection: 'row-reverse', height: 60 })
          .children(h.view.style({ float: 'left', ...float })),
      ]);
      assert.deepStrictEqual(boxes, ['120 0 40 20', '0 0 40 20']);
    }),
  );

  it.effect('keep text out from under them in a padded view', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn(page, (h) => [
        h.view
          .style({ padding: 10 })
          .children(
            h.view.style({ float: 'left', width: 60, height: 10 }),
            h.text.children(words(6)),
          ),
      ]);
      assert.deepStrictEqual(
        text.map(([left]) => left),
        [90, 30],
      );
    }),
  );

  it.effect('are cleared by the boxes after them on their side', () =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn(page, (h) => [
        h.view.style({ float: 'left', width: 40, height: 30, marginBottom: 4 }),
        h.view.style({ float: 'right', width: 40, height: 60 }),
        h.view.style({ clear: 'left', height: 10, ...red }),
        h.view.style({ clear: 'both', height: 10, ...red }),
      ]);
      assert.deepStrictEqual(boxes, ['20 54 160 10', '20 80 160 10']);
    }),
  );

  it.effect.each(['circle(50%)', 'ellipse(50% 50%)', 'polygon(0 0, 100% 0, 0 100%)'])(
    'let text follow the shape %s',
    (shapeOutside) =>
      Effect.gen(function* () {
        const { text } = yield* drawnIn(page, (h) => [
          h.view.style({ float: 'left', width: 80, height: 80, shapeOutside }),
          h.text.children(words(60)),
        ]);
        const lefts = text.map(([left]) => left);
        assert.isAbove(new Set(lefts).size, 3);
        assert.isAtMost(Math.max(...lefts), 100);
        assert.strictEqual(lefts.at(-1), 20);
      }),
  );

  it.effect('push what comes after a text down as the text grows beside them', () =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn(page, (h) => [
        h.view.style({ float: 'left', width: 130, height: 40 }),
        h.text.children(words(4)),
        h.view.style({ height: 10, ...red }),
      ]);
      assert.deepStrictEqual(boxes, ['20 60 160 10']);
    }),
  );
});

describe('floats react-pdf hangs on', () => {
  it.effect('lays out an empty text after a float', () =>
    Effect.gen(function* () {
      const pdf = yield* render((h) =>
        h.document.children(
          largePage(h).children(
            h.view.style({ float: 'left', width: 40, height: 40 }),
            h.text,
            h.text.children('After'),
          ),
        ),
      );
      assert.include(pdf, '%%EOF');
    }),
  );

  it.effect('lays out a text billions of points above the bottom of a float', () =>
    Effect.gen(function* () {
      const pdf = yield* render((h) =>
        h.document.children(
          largePage(h).children(
            h.view
              .style({ flexDirection: 'column-reverse', height: 100 })
              .children(
                h.view.style({ float: 'left', width: 40, height: 40, flexShrink: 0 }),
                h.view.style({ flexBasis: 200, flexShrink: 0 }),
                ...[29.8, 75.4, 41.1].map((flexBasis) => h.view.style({ flexBasis })),
                h.text.style({ flexShrink: 0 }).children('After'),
              ),
          ),
        ),
      );
      assert.include(pdf, '%%EOF');
    }),
  );
});
