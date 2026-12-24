// Ported from pdfkit's `EmbeddedFont` (lib/font/embedded.js), MIT License, Copyright (c) 2014
// Devon Govett, and react-pdf's glyph encoding (packages/render/src/operations/encodeGlyphs.ts),
// MIT License, Copyright (c) 2017-present Diego Muracciole.

import * as Effect from 'effect/Effect';
import * as Result from 'effect/Result';
import type * as fontkit from 'fontkit';

import { UnsupportedError, CorruptError, AssetError } from '../../PdfAssets.ts';
import { reasonOf } from '../bytes.ts';
import { PdfRef } from '../file/pdfSyntax.ts';
import { type EmbeddableFont, embeddedFont } from './embeddedFont.ts';
import type { Font } from './font.ts';

const outlines = ['glyf', 'CFF '];

export function unsupportedFont(family: string) {
  return new UnsupportedError({
    message: `the font for "${family}" isn't a TrueType, OpenType or WOFF file with TrueType or CFF outlines`,
  });
}

export function corruptFont(family: string) {
  return (cause: unknown) =>
    new CorruptError({
      message: `the font for "${family}" can't be read: ${reasonOf(cause)}`,
      cause,
    });
}

export const parseEmbedded = Effect.fnUntraced(function* (
  create: typeof fontkit.create,
  bytes: Uint8Array,
  family: string,
): Effect.fn.Return<Font, UnsupportedError | CorruptError> {
  const corrupt = corruptFont(family);
  const parsed = yield* Effect.try({
    try: () => create(bytes) as EmbeddableFont,
    catch: corrupt,
  });
  const { tables } = parsed.directory;
  if (!outlines.some((tag) => Object.hasOwn(tables, tag))) {
    return yield* unsupportedFont(family);
  }
  for (const [tag, { offset, length, compLength }] of Object.entries(tables)) {
    if (offset + (compLength ?? length) > bytes.length) {
      return yield* corrupt(`it ends inside its ${tag.trim()} table`);
    }
  }
  return yield* Effect.try({
    try: () => {
      const font = embeddedFont(parsed, family);
      font.layout(' A');
      font.program('F1').objects(() => new PdfRef(1), new PdfRef(1));
      return font;
    },
    catch: corrupt,
  });
});

const signatures = new Set(['\0\u0001\0\0', 'OTTO', 'true', 'wOFF']);

export type ParseFont = (
  bytes: Uint8Array,
  family: string,
) => Effect.Effect<Font, UnsupportedError | CorruptError>;

export const fontParser: Effect.Effect<ParseFont> = Effect.promise(() => import('fontkit')).pipe(
  Effect.map(
    ({ create }): ParseFont =>
      (bytes, family) =>
        signatures.has(String.fromCharCode(...bytes.subarray(0, 4)))
          ? parseEmbedded(create, bytes, family)
          : Effect.fail(unsupportedFont(family)),
  ),
);

export function failingWith(font: Font, error: (cause: unknown) => AssetError): Font {
  const attempt =
    <Args extends ReadonlyArray<unknown>, A>(read: (...args: Args) => A) =>
    (...args: Args): A =>
      Result.getOrThrowWith(
        Result.try(() => read(...args)),
        error,
      );
  return {
    ...font,
    hasGlyph: attempt(font.hasGlyph),
    glyph: attempt(font.glyph),
    layout: attempt(font.layout),
    program: attempt((id) => {
      const { encode, objects } = font.program(id);
      return { encode: attempt(encode), objects: attempt(objects) };
    }),
  };
}
