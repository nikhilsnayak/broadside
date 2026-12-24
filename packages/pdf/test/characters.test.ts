import { readFile } from 'node:fs/promises';

import { PdfAssets, PdfRender, type Pdf } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';

import { drawsTheSame, render, type Template } from './utils/render.ts';

function draw(style: Pdf.Style, text: string) {
  return render((h) => h.document.children(h.page.children(h.text.style(style).children(text))));
}

function file(name: string) {
  return Effect.promise(async () =>
    Uint8Array.from(await readFile(new URL(`./fixtures/fonts/${name}`, import.meta.url))),
  );
}
const notoSans = file('NotoSans-Regular.ttf');
const roboto = file('Roboto-Regular.ttf');

function baseFonts(pdf: string) {
  return Array.from(
    pdf.matchAll(/\/Subtype \/Type[01]\n\/BaseFont \/(?:\w+\+)?(\S+)/gu),
    ([, name]) => name,
  );
}

function codes(pdf: string) {
  return Array.from(pdf.matchAll(/<([0-9a-f]*)>/gu), ([, hex]) => hex).join('');
}

function below(text: string) {
  return render((h) =>
    h.document.children(
      h.page.children(h.text(text), h.view.props({ bookmark: { title: 'Below' } }).children()),
    ),
  ).pipe(Effect.map((pdf) => pdf.match(/\/XYZ [^\]]+/u)?.[0]));
}

describe('currency symbols the standard fonts lack', () => {
  it.effect('are drawn in the face that matches the text', () =>
    Effect.gen(function* () {
      for (const [style, font] of [
        [{}, 'NotoSans-Regular'],
        [{ fontWeight: 'bold' }, 'NotoSans-Bold'],
        [{ fontFamily: 'Helvetica-Bold' }, 'NotoSans-Bold'],
        [{ fontFamily: 'Times-Roman', fontStyle: 'italic' }, 'NotoSerif-Italic'],
        [{ fontFamily: 'Courier', fontWeight: 'bold' }, 'NotoSansMono-Bold'],
        [{ fontFamily: 'Courier', fontStyle: 'italic' }, 'NotoSansMono-Regular'],
      ] as const) {
        const pdf = yield* draw(style, '₹500');
        assert.include(baseFonts(pdf), font);
      }
    }),
  );

  it.effect('are in every family', () =>
    Effect.gen(function* () {
      for (const fontFamily of ['Helvetica', 'Times-Roman', 'Courier']) {
        const pdf = yield* draw({ fontFamily }, '₡₦₨₩₪₫₭₮₱₲₴₵₸₹₺₼₽₾₿');
        assert.include(pdf, '%%EOF');
      }
    }),
  );

  it.effect('are drawn in a dynamic text and a dynamic view', () =>
    Effect.gen(function* () {
      const text = yield* render((h) =>
        h.document.children(h.page.children(h.text.props({ render: () => '₹5' }))),
      );
      const view = yield* render((h) =>
        h.document.children(h.page.children(h.view.props({ render: () => h.text('₹5') }))),
      );
      assert.include(baseFonts(text), 'NotoSans-Regular');
      assert.include(baseFonts(view), 'NotoSans-Regular');
    }),
  );

  it.effect('leave the line height as it is', () =>
    Effect.gen(function* () {
      const dollars = yield* below('$5');
      const rupees = yield* below('₹5');
      assert.isDefined(dollars);
      assert.strictEqual(rupees, dollars);
    }),
  );

  it.effect('leave every other character to the standard font', () =>
    Effect.gen(function* () {
      const pdf = yield* draw({}, '₹5…');
      assert.include(pdf, '[<3585> 0] TJ');
    }),
  );

  it.effect('take an ellipsis where the text is cut off', () =>
    Effect.gen(function* () {
      const pdf = yield* draw(
        { maxLines: 1, textOverflow: 'ellipsis', width: 110, fontSize: 16 },
        'Cut off ₹₹₹₹₹ ₹₹₹₹₹',
      );
      assert.include(pdf, '[<0000> <20b9> <2026>]');
    }),
  );

  it.effect('stay when a font is loaded as Helvetica', () =>
    Effect.gen(function* () {
      const bytes = yield* roboto;
      const pdf = yield* draw({}, '₾5').pipe(
        Effect.provide(PdfAssets.layerFonts({ Helvetica: { normal: { 400: bytes } } })),
      );
      assert.deepStrictEqual(
        new Set(baseFonts(pdf)),
        new Set(['NotoSans-Regular', 'Roboto-Regular']),
      );
    }),
  );

  it.effect('come from a loaded font that has them', () =>
    Effect.gen(function* () {
      const bytes = yield* notoSans;
      const pdf = yield* draw({ fontFamily: 'Sans', fontWeight: 'bold' }, '₹').pipe(
        Effect.provide(PdfAssets.layerFonts({ Sans: { normal: { 400: bytes } } })),
      );
      assert.deepStrictEqual(baseFonts(pdf), ['NotoSans-Regular']);
    }),
  );
});

describe('characters outside WinAnsi that Intl writes', () => {
  it.effect('are drawn as the closest character', () =>
    Effect.gen(function* () {
      for (const [written, drawn] of [
        ['1\u2009–\u20032\u30003\u20074', '1 – 2 3\u00A04'],
        ['\u22125,00 kr', '–5,00 kr'],
      ] as const) {
        const pdf = yield* draw({}, written);
        const expected = yield* draw({}, drawn);
        assert.strictEqual(codes(pdf), codes(expected));
      }
    }),
  );
});

describe('the missingCharacter option', () => {
  const replacing = (view: Template, missingCharacter = '?') =>
    render(view, { compress: false, missingCharacter });
  const sentence =
    (text: string): Template =>
    (h) =>
      h.document.children(h.page.children(h.text(text)));

  it.effect('is drawn once for each character as a reader sees it', () =>
    Effect.gen(function* () {
      for (const [written, drawn] of [
        ['東京 Kraków–Łódź ☀', '?? Kraków–?ód? ?'],
        ['क्षि', '?'],
        ['👨‍👩‍👧', '?'],
        ['Łukasz', '?ukasz'],
      ] as const) {
        yield* drawsTheSame(replacing(sentence(written)), render(sentence(drawn)));
      }
    }),
  );

  it.effect('leaves characters the fonts have, and invisible ones, as they are', () =>
    Effect.gen(function* () {
      for (const text of [
        'Zoë paid ₹500 – 5\u{2009}€',
        '\u{2066}©\u{FE0F}\u{2069}a\u{200B}b\tc\nd',
        'co\u{AD}op',
      ]) {
        yield* drawsTheSame(replacing(sentence(text)), render(sentence(text)));
      }
    }),
  );

  it.effect('leaves a letter and its mark that a loaded font has', () =>
    Effect.gen(function* () {
      const bytes = yield* notoSans;
      const FontsLayer = PdfAssets.layerFonts({ Sans: { normal: { 400: bytes } } });
      const marked: Template = (h) =>
        h.document.children(h.page.style({ fontFamily: 'Sans' }).children(h.text('X\u{302} pay')));
      yield* drawsTheSame(
        replacing(marked).pipe(Effect.provide(FontsLayer)),
        render(marked).pipe(Effect.provide(FontsLayer)),
      );
    }),
  );

  it.effect('leaves a character drawn in the font of the text before it', () =>
    Effect.gen(function* () {
      const bytes = yield* notoSans;
      const FontsLayer = PdfAssets.layerFonts({ Sans: { normal: { 400: bytes } } });
      const nested =
        (first: string, second: string): Template =>
        (h) =>
          h.document.children(
            h.page
              .style({ fontFamily: 'Sans' })
              .children(
                h.text.children(first, h.text.style({ fontFamily: 'Helvetica' }).children(second)),
              ),
          );
      const draws = (actual: Template, expected: Template) =>
        drawsTheSame(replacing(actual), render(expected)).pipe(Effect.provide(FontsLayer));
      yield* draws(nested('Ł ', 'Ły'), nested('Ł ', 'Ły'));
      yield* draws(nested('Ł\n', 'Ły'), nested('Ł\n', '?y'));
    }),
  );

  it.effect('replaces a letter and its mark together when no font has them', () =>
    drawsTheSame(replacing(sentence('Zoe\u{308} x\u{308}')), render(sentence('Zoë ?'))),
  );

  it.effect('keeps the styles of nested texts when its length differs', () =>
    Effect.gen(function* () {
      const nested =
        (first: string, second: string): Template =>
        (h) =>
          h.document.children(
            h.page.children(
              h.text.children(
                `${first} and `,
                h.text.style({ fontWeight: 'bold', color: 'red' }).children(second),
                ' after',
              ),
            ),
          );
      yield* drawsTheSame(replacing(nested('☀', '東京'), '[?]'), render(nested('[?]', '[?][?]')));
    }),
  );

  it.effect('is drawn in a dynamic text and a dynamic view', () =>
    Effect.gen(function* () {
      const dynamic =
        (text: string): Template =>
        (h) =>
          h.document.children(
            h.page.children(
              h.text.props({ render: () => text }),
              h.view.props({ render: () => h.text(text) }),
            ),
          );
      yield* drawsTheSame(replacing(dynamic('東京')), render(dynamic('??')));
    }),
  );

  it.effect('can be a built-in currency symbol', () =>
    drawsTheSame(replacing(sentence('東'), '₹'), render(sentence('₹'))),
  );

  it.effect('fails the render when no font has it', () =>
    Effect.gen(function* () {
      const error = yield* replacing(sentence('東京'), '☃').pipe(Effect.flip);
      assert.instanceOf(error, PdfRender.CharacterError);
      assert.strictEqual(error.character, '☃');
    }),
  );
});

describe('a letter stored apart from its mark', () => {
  const sentence =
    (text: string): Template =>
    (h) =>
      h.document.children(h.page.children(h.text(text)));

  it.effect('is drawn as one character when only that is in a font', () =>
    drawsTheSame(render(sentence('Zoe\u{308} A\u{30A}s')), render(sentence('Zoë Ås'))),
  );

  it.effect('fails the render when no font has either form', () =>
    Effect.gen(function* () {
      const error = yield* render(sentence('x\u{308}')).pipe(Effect.flip);
      assert.instanceOf(error, PdfRender.CharacterError);
      assert.strictEqual(error.character, '\u{308}');
    }),
  );
});

describe('characters no font has', () => {
  it.effect('fail the render, naming the character and its text', () =>
    Effect.gen(function* () {
      const error = yield* draw({}, 'Łukasz paid ₹500').pipe(Effect.flip);
      assert.instanceOf(error, PdfRender.CharacterError);
      assert.strictEqual(
        error.message,
        'No font has "Ł" (U+0141) in "Łukasz". Load one that does with PdfAssets.layerFonts and name it in fontFamily',
      );
      const emoji = yield* draw({}, 'Thanks 😀').pipe(Effect.flip);
      assert.include(emoji.message, '"😀" (U+1F600)');
    }),
  );

  it.effect('draw nothing when they are invisible', () =>
    Effect.gen(function* () {
      const plain = yield* draw({}, '©ab');
      const marked = yield* draw({}, '\u{2066}©\u{FE0F}a\u{2028}\u{200B}b\u{FEFF}\u{2028}');
      assert.strictEqual(codes(marked), codes(plain));
    }),
  );
});
