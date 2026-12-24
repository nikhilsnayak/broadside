import { PdfAssets } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';
import * as Exit from 'effect/Exit';

import { readFixture } from './utils/assets.ts';
import { baseFonts } from './utils/read.ts';
import { renderInPage, renderText } from './utils/render.ts';

const notoSans = readFixture('fonts/NotoSans-Regular.ttf');

function damagedGlyphs() {
  const bytes = notoSans.slice();
  const view = new DataView(bytes.buffer);
  const at = new TextDecoder('latin1').decode(bytes).indexOf('glyf');
  const start = view.getUint32(at + 8);
  const length = view.getUint32(at + 12);
  return bytes.fill(0xff, start + length / 2, start + length);
}

const SansLayer = PdfAssets.layerFonts({
  Sans: { normal: { 400: notoSans, 700: readFixture('fonts/NotoSans-Bold.ttf') } },
  Roboto: { normal: { 400: readFixture('fonts/Roboto-Regular.ttf') } },
});

function textLines(pdf: string) {
  return Array.from(pdf.matchAll(/\/(F\d+) \S+ Tf\n\[(.*)\] TJ/gu), ([, font, glyphs]) => [
    font,
    glyphs,
  ]);
}

function origins(pdf: string) {
  return Array.from(pdf.matchAll(/^1 0 0 1 (\S+) (\S+) Tm$/gmu), ([, x, y]) => [
    Number(x),
    Number(y),
  ]);
}

describe('PdfAssets.layerFonts', () => {
  it.effect('embeds the font a text uses, holding the characters drawn', () =>
    Effect.gen(function* () {
      const pdf = yield* renderText({ fontFamily: 'Sans' }, 'Ła');
      assert.deepStrictEqual(baseFonts(pdf), ['CZZZZZ+NotoSans-Regular']);
      assert.include(pdf, '[<0000> <0141> <0061>]');
    }).pipe(Effect.provide(SansLayer)),
  );

  it.effect('picks the nearest weight', () =>
    Effect.gen(function* () {
      for (const [fontWeight, name] of [
        [300, 'Regular'],
        [500, 'Regular'],
        [600, 'Bold'],
        [900, 'Bold'],
      ] as const) {
        const pdf = yield* renderText({ fontFamily: 'Sans', fontWeight }, 'Ła');
        assert.deepStrictEqual(baseFonts(pdf), [`CZZZZZ+NotoSans-${name}`]);
      }
    }).pipe(Effect.provide(SansLayer)),
  );

  it.effect('draws each character in the first family that has it', () =>
    Effect.gen(function* () {
      const pdf = yield* renderText({ fontFamily: ['Helvetica', 'Sans'] }, 'a₹5');
      assert.deepStrictEqual(
        textLines(pdf).map(([font]) => font),
        ['F1', 'F2', 'F1'],
      );
    }).pipe(Effect.provide(SansLayer)),
  );

  it.effect('keeps a word whole where the font changes', () =>
    Effect.gen(function* () {
      const style = { fontFamily: ['Helvetica', 'Sans'], fontSize: 12, width: 62 } as const;
      const pdf = yield* renderText(style, 'pay now ₹500');
      assert.deepStrictEqual(textLines(pdf), [
        ['F1', '<7061> 30 <79206e6f> 15 <77> 0 <20> 0'],
        ['F2', '<0001> 0'],
        ['F1', '<353030> 0'],
      ]);
    }).pipe(Effect.provide(SansLayer)),
  );

  it.effect('draws nested text in its own families', () =>
    Effect.gen(function* () {
      const pdf = yield* renderInPage((h) =>
        h.text
          .style({ fontFamily: 'Sans' })
          .children('pay ', h.text.style({ fontFamily: ['Helvetica', 'Sans'] }).children('₹50')),
      );
      assert.deepStrictEqual(
        textLines(pdf).map(([font]) => font),
        ['F2', 'F2', 'F1'],
      );
    }).pipe(Effect.provide(SansLayer)),
  );

  it.effect('keeps a mark where the font puts it, however its line is spaced', () =>
    Effect.gen(function* () {
      for (const style of [
        {},
        { letterSpacing: 5 },
        { width: 100, textAlign: 'justify' },
      ] as const) {
        const pdf = yield* renderText({ fontFamily: 'Sans', ...style }, 'X\u0302 pay now pay now');
        const [start, mark] = origins(pdf);
        assert.deepStrictEqual(
          [start, mark],
          [
            [0, 841.890015],
            [5.22, 845.094015],
          ],
        );
      }
    }).pipe(Effect.provide(SansLayer)),
  );

  it.effect('scales a font of any size of em', () =>
    Effect.gen(function* () {
      const pdf = yield* renderText(
        { fontFamily: 'Roboto', fontSize: 10, verticalAlign: 'super' },
        'Pay',
      );
      const widths = /\/W \[0 \[(.*)\]\]/u.exec(pdf)?.[1]?.split(' ').map(Number) ?? [];
      assert.deepStrictEqual(widths.map(Math.round), [443, 631, 544, 473]);
      const [[, start = 0] = [], [, raised = 0] = []] = origins(pdf);
      assert.closeTo(raised - start, 4, 1e-6);
    }).pipe(Effect.provide(SansLayer)),
  );

  it.effect('fails the render that draws a damaged glyph', () =>
    Effect.gen(function* () {
      const FontLayer = PdfAssets.layerFonts({ Sans: { normal: { 400: damagedGlyphs() } } });
      const error = yield* renderText({ fontFamily: 'Sans' }, 'Pay ₹50').pipe(
        Effect.provide(FontLayer),
        Effect.flip,
      );
      assert.strictEqual(error._tag, 'AssetError');
      assert.include(error.message, `the font for "Sans" can't be read`);
    }),
  );

  it.effect('a style the family lacks is a defect', () =>
    Effect.gen(function* () {
      const exit = yield* renderText({ fontFamily: 'Sans', fontStyle: 'italic' }, 'a').pipe(
        Effect.exit,
      );
      assert.isTrue(Exit.hasDies(exit));
    }).pipe(Effect.provide(SansLayer)),
  );
});
