import { readFile } from 'node:fs/promises';

import { PdfAssets, PdfRender } from '@broadside/pdf';
import type { Pdf } from '@broadside/pdf';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';

import { render } from './utils/render.ts';

const draw = (style: Pdf.Style, text: string) =>
  render((h) => h.document.children(h.page.children(h.text.style(style).children(text))));

const file = (name: string) =>
  Effect.promise(async () =>
    Uint8Array.from(await readFile(new URL(`./fixtures/fonts/${name}`, import.meta.url))),
  );
const notoSans = file('NotoSans-Regular.ttf');
const roboto = file('Roboto-Regular.ttf');

const baseFonts = (pdf: string) =>
  Array.from(
    pdf.matchAll(/\/Subtype \/Type[01]\n\/BaseFont \/(?:\w+\+)?(\S+)/gu),
    ([, name]) => name,
  );

const codes = (pdf: string) =>
  Array.from(pdf.matchAll(/<([0-9a-f]*)>/gu), ([, hex]) => hex).join('');

const below = (text: string) =>
  render((h) =>
    h.document.children(
      h.page.children(h.text(text), h.view.props({ bookmark: { title: 'Below' } }).children()),
    ),
  ).pipe(Effect.map((pdf) => pdf.match(/\/XYZ [^\]]+/u)?.[0]));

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
        yield* draw({ fontFamily }, '₡₦₨₩₪₫₭₮₱₲₴₵₸₹₺₼₽₾₿');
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
        ['1\u2009–\u20032\u30003\u20074', '1 – 2 3\u00a04'],
        ['\u22125,00 kr', '–5,00 kr'],
      ] as const) {
        const pdf = yield* draw({}, written);
        const expected = yield* draw({}, drawn);
        assert.strictEqual(codes(pdf), codes(expected));
      }
    }),
  );
});

describe('characters no font has', () => {
  it.effect('fail the render, naming the character and its text', () =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(draw({}, 'Łukasz paid ₹500'));
      assert.instanceOf(error, PdfRender.CharacterError);
      assert.strictEqual(
        error.message,
        'No font has "Ł" (U+0141) in "Łukasz". Load one that does with PdfAssets.layerFonts and name it in fontFamily',
      );
      const emoji = yield* Effect.flip(draw({}, 'Thanks 😀'));
      assert.include(emoji.message, '"😀" (U+1F600)');
    }),
  );

  it.effect('draw nothing when they are invisible', () =>
    Effect.gen(function* () {
      const plain = yield* draw({}, '©ab');
      const marked = yield* draw({}, '⁦©️a ​b﻿ ');
      assert.strictEqual(codes(marked), codes(plain));
    }),
  );
});
