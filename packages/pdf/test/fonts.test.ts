import { readFileSync } from 'node:fs';
import { inspect } from 'node:util';

import { Pdf, PdfAssets, PdfRender } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';
import * as Exit from 'effect/Exit';
import * as Layer from 'effect/Layer';

function file(name: string) {
  return new Uint8Array(readFileSync(new URL(`./fixtures/fonts/${name}`, import.meta.url)));
}

const regular = file('NotoSans-Regular.ttf');

function withoutTable(tag: string) {
  const bytes = regular.slice();
  const at = new TextDecoder('latin1').decode(bytes).indexOf(tag);
  bytes.set(new TextEncoder().encode('none'), at);
  return bytes;
}

function damagedGlyphs() {
  const bytes = regular.slice();
  const view = new DataView(bytes.buffer);
  const at = new TextDecoder('latin1').decode(bytes).indexOf('glyf');
  const start = view.getUint32(at + 8);
  const length = view.getUint32(at + 12);
  return bytes.fill(0xff, start + length / 2, start + length);
}

const SansLayer = PdfAssets.layerFonts({
  Sans: { normal: { 400: file('NotoSans-Regular.ttf'), 700: file('NotoSans-Bold.ttf') } },
  Roboto: { normal: { 400: file('Roboto-Regular.ttf') } },
});

function render(view: (h: Pdf.H<never>) => Pdf.NoTextInput<never>) {
  return PdfRender.render(
    Pdf.template({ name: 'Fonts' }).make({
      view: (h) => h.document.children(h.page.children(view(h))),
    }),
    {},
    { compress: false },
  ).pipe(Effect.map((bytes) => new TextDecoder('latin1').decode(bytes)));
}

function draw(style: Pdf.Style, text: string) {
  return render((h) => h.text.style(style).children(text));
}

function baseFonts(pdf: string) {
  return Array.from(pdf.matchAll(/\/Subtype \/Type[01]\n\/BaseFont \/(\S+)/gu), ([, name]) => name);
}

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
      const pdf = yield* draw({ fontFamily: 'Sans' }, 'Ła');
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
        const pdf = yield* draw({ fontFamily: 'Sans', fontWeight }, 'Ła');
        assert.deepStrictEqual(baseFonts(pdf), [`CZZZZZ+NotoSans-${name}`]);
      }
    }).pipe(Effect.provide(SansLayer)),
  );

  it.effect('draws each character in the first family that has it', () =>
    Effect.gen(function* () {
      const pdf = yield* draw({ fontFamily: ['Helvetica', 'Sans'] }, 'a₹5');
      assert.deepStrictEqual(
        textLines(pdf).map(([font]) => font),
        ['F1', 'F2', 'F1'],
      );
    }).pipe(Effect.provide(SansLayer)),
  );

  it.effect('keeps a word whole where the font changes', () =>
    Effect.gen(function* () {
      const style = { fontFamily: ['Helvetica', 'Sans'], fontSize: 12, width: 62 } as const;
      const pdf = yield* draw(style, 'pay now ₹500');
      assert.deepStrictEqual(textLines(pdf), [
        ['F1', '<7061> 30 <79206e6f> 15 <77> 0 <20> 0'],
        ['F2', '<0001> 0'],
        ['F1', '<353030> 0'],
      ]);
    }).pipe(Effect.provide(SansLayer)),
  );

  it.effect('draws nested text in its own families', () =>
    Effect.gen(function* () {
      const pdf = yield* render((h) =>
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
        const pdf = yield* draw({ fontFamily: 'Sans', ...style }, 'X\u0302 pay now pay now');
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
      const pdf = yield* draw(
        { fontFamily: 'Roboto', fontSize: 10, verticalAlign: 'super' },
        'Pay',
      );
      const widths = /\/W \[0 \[(.*)\]\]/u.exec(pdf)?.[1]?.split(' ').map(Number) ?? [];
      assert.deepStrictEqual(widths.map(Math.round), [443, 631, 544, 473]);
      const [[, start = 0] = [], [, raised = 0] = []] = origins(pdf);
      assert.closeTo(raised - start, 4, 1e-6);
    }).pipe(Effect.provide(SansLayer)),
  );

  it.effect('loads each font once for every render that shares it', () => {
    const loaded: Array<string> = [];
    const FontLayer = PdfAssets.layerFonts({ Sans: { normal: { 400: 'sans.ttf' } } }).pipe(
      Layer.provide(
        Layer.succeed(PdfAssets.Assets, {
          load: ({ uri }) => Effect.sync(() => (loaded.push(uri), regular)),
        }),
      ),
    );
    return Effect.gen(function* () {
      yield* draw({ fontFamily: 'Sans' }, 'Ł');
      yield* draw({ fontFamily: 'Sans' }, 'a');
      assert.deepStrictEqual(loaded, ['sans.ttf']);
    }).pipe(Effect.provide(FontLayer));
  });

  it.effect('fails when a font cannot be loaded or read', () =>
    Effect.gen(function* () {
      const failure = (src: PdfAssets.AssetInput) =>
        PdfAssets.layerFonts({ Sans: { normal: { 400: src } } }).pipe(
          Layer.build,
          Effect.scoped,
          Effect.flip,
          Effect.map((error) => `${error.reason._tag}: ${error.message}`),
        );
      const messages = yield* Effect.forEach(
        [
          './missing.ttf',
          new Uint8Array([1, 2, 3]),
          'data:font/ttf,plain',
          'data:font/ttf;base64,A===',
          regular.slice(0, 40),
          regular.slice(0, regular.length / 2),
          withoutTable('post'),
          withoutTable('glyf'),
        ],
        failure,
        { concurrency: 1 },
      );
      assert.deepStrictEqual(
        messages.map((message) => message.replace(/^(CorruptError: .*can't be read: ).*/u, '$1…')),
        [
          "LoadError: Can't load ./missing.ttf: the default PdfAssets loads http and https URLs; provide PdfAssets.layerPlatform to read files",
          'UnsupportedError: Can\'t load the given bytes: the font for "Sans" isn\'t a TrueType, OpenType or WOFF file with TrueType or CFF outlines',
          "UnsupportedError: Can't load data:font/ttf,…: it is not a base64 data URL",
          "CorruptError: Can't load data:font/ttf;base64,…: Found a '=' character, but it is not at the end",
          `CorruptError: Can't load the given bytes: the font for "Sans" can't be read: …`,
          `CorruptError: Can't load the given bytes: the font for "Sans" can't be read: …`,
          `CorruptError: Can't load the given bytes: the font for "Sans" can't be read: …`,
          `UnsupportedError: Can't load the given bytes: the font for "Sans" isn't a TrueType, OpenType or WOFF file with TrueType or CFF outlines`,
        ],
      );
    }),
  );

  it.effect('fails the render that draws a damaged glyph', () =>
    Effect.gen(function* () {
      const FontLayer = PdfAssets.layerFonts({ Sans: { normal: { 400: damagedGlyphs() } } });
      const error = yield* draw({ fontFamily: 'Sans' }, 'Pay ₹50').pipe(
        Effect.provide(FontLayer),
        Effect.flip,
      );
      assert.strictEqual(error._tag, 'AssetError');
      assert.include(error.message, `the font for "Sans" can't be read`);
    }),
  );

  it.effect('leaves a damaged data URL out of the error', () =>
    Effect.gen(function* () {
      const src = `data:font/ttf;base64,${'A'.repeat(500)}=A`;
      const error = yield* PdfAssets.layerFonts({ Sans: { normal: { 400: src } } }).pipe(
        Layer.build,
        Effect.scoped,
        Effect.flip,
      );
      assert.notInclude(inspect(error, { depth: null }), 'AAAA');
    }),
  );

  it.effect('a style the family lacks is a defect', () =>
    Effect.gen(function* () {
      const exit = yield* draw({ fontFamily: 'Sans', fontStyle: 'italic' }, 'a').pipe(Effect.exit);
      assert.isTrue(Exit.hasDies(exit));
    }).pipe(Effect.provide(SansLayer)),
  );
});

describe('types', () => {
  it('rule out a family without a normal style, a style without a font and a body on a GET', () => {
    // @ts-expect-error the family has only an italic
    const italicOnly: PdfAssets.FontFaces = { italic: { 400: 'italic.ttf' } };
    // @ts-expect-error the normal style has no fonts
    const empty: PdfAssets.FontFaces = { normal: {} };
    // @ts-expect-error 450 isn't a weight
    const weight: PdfAssets.FontFaces = { normal: { 400: 'a.ttf', 450: 'b.ttf' } };
    // @ts-expect-error a GET request has no body
    const request: PdfAssets.AssetRequest = { uri: 'a.ttf', method: 'GET', body: 'a' };
    assert.strictEqual([italicOnly, empty, weight, request].length, 4);
  });
});
