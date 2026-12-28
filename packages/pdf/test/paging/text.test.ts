import type { Pdf } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';

import { drawnIn, red, rowStyle, words } from '../utils/drawn.ts';

describe('text across pages', () => {
  it.effect('leaves no padding where a text is cut, nor a page for only its padding', () =>
    Effect.gen(function* () {
      const cut = yield* drawnIn({ size: [200, 100] }, (h) => [
        h.text.props({ orphans: 1, widows: 1 }).style({ padding: 10 }).children(words(36)),
      ]);
      const ending = yield* drawnIn({ size: [200, 100] }, (h) => [
        h.text.style({ paddingBottom: 30 }).children(words(24)),
      ]);
      assert.deepStrictEqual(cut.text, [
        [30, 39],
        [30, 49],
        [30, 59],
        [30, 69],
        [30, 79],
        [30, 29],
      ]);
      assert.strictEqual(ending.pages, 1);
    }),
  );

  it.effect('keeps the width its widest line gave it', () =>
    Effect.gen(function* () {
      const lines = (h: Pdf.H<never>) => [
        ...Array.from({ length: 6 }, () => h.text.children('word')),
        h.text.children(words(4)),
      ];
      const column = yield* drawnIn({ size: [200, 100] }, (h) => [
        h.view.style({ alignSelf: 'flex-end' }).children(...lines(h)),
      ]);
      const row = yield* drawnIn({ size: [200, 100] }, (h) => [
        h.view
          .style({ flexDirection: 'row' })
          .children(h.view.children(...lines(h)), h.view.style({ width: 5, height: 5, ...red })),
      ]);
      const [first] = column.text;
      assert.strictEqual(column.pages, 2);
      assert.isTrue(column.text.every(([x]) => x === first?.[0]));
      const whole = yield* drawnIn({ size: [200, 300] }, (h) => [
        h.view
          .style({ flexDirection: 'row' })
          .children(h.view.children(...lines(h)), h.view.style({ width: 5, height: 5, ...red })),
      ]);
      assert.deepStrictEqual(row.boxes, whole.boxes);
    }),
  );

  it.effect('continues the border of a text whose lines fit', () =>
    Effect.gen(function* () {
      const { boxes, text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 135 }),
        h.text.style({ borderWidth: 3, padding: 9, ...red }).children('word'),
      ]);
      assert.deepStrictEqual(boxes, ['20 155 160 25', '20 20 160 12']);
      assert.strictEqual(text.length, 1);
    }),
  );

  it.effect('moves a text with fewer lines than its orphans as a whole', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 145 }),
        h.text.props({ orphans: 3 }).style({ width: 30 }).children(words(2)),
      ]);
      assert.deepStrictEqual(text, [
        [20, 29],
        [20, 39],
      ]);
    }),
  );

  it.effect('keeps the text that fits above the one that moves in a reversed column', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 300] }, (h) => [
        h.view.style({ height: 235 }),
        h.view
          .style({ flexDirection: 'column-reverse' })
          .children(h.text.children(words(20)), h.text.children('upper')),
      ]);
      assert.deepStrictEqual(text[0], [20, 264]);
      assert.deepStrictEqual(text[1], [20, 29]);
    }),
  );

  it.effect('draws a text up to its own maxHeight in a shorter box', () =>
    Effect.gen(function* () {
      const drawn = (maxHeight: number) =>
        drawnIn({ size: [200, 200] }, (h) => [
          h.view
            .style({ height: 30 })
            .children(h.text.style({ maxHeight, flexShrink: 0 }).children(words(30))),
        ]);
      const fits = yield* drawn(100);
      const cut = yield* drawn(45);
      assert.strictEqual(fits.text.length, 5);
      assert.strictEqual(cut.text.length, 4);
    }),
  );

  it.effect('keeps the background of a column whose only line sits on the page end', () =>
    Effect.gen(function* () {
      const { boxes } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view
          .style(rowStyle)
          .children(
            h.view
              .style({ width: 60 })
              .children(...Array.from({ length: 32 }, () => h.text.children('word'))),
            h.view.style({ width: 60, paddingTop: 155, ...red }).children(h.text.children('word')),
          ),
      ]);
      assert.deepStrictEqual(boxes, ['60 0 60 160', '60 0 60 160']);
    }),
  );

  it.effect('makes room for the lines that move early out of a text with a height', () =>
    Effect.gen(function* () {
      const { text } = yield* drawnIn({ size: [200, 200] }, (h) => [
        h.view.style({ height: 125 }),
        h.text.style({ height: 40, width: 25 }).children(words(4)),
        h.text.children('word'),
      ]);
      assert.deepStrictEqual(
        text.map(([, bottom]) => bottom),
        [154, 164, 29, 39, 49],
      );
    }),
  );
});
