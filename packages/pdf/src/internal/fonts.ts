import * as Context from 'effect/Context';
import * as Effect from 'effect/Effect';
import * as Result from 'effect/Result';
import type { Renderer } from 'effect/ui';

import type { AssetError, CorruptError, UnsupportedError } from '../PdfAssets.ts';
import { parseEmbedded, unsupportedFont } from './embedded.ts';
import { fontResolver, type Font, type ResolveFont } from './font.ts';
import type { Resolved } from './style.ts';

export const Fonts: Context.Reference<ResolveFont> = Context.Reference<ResolveFont>(
  '@broadside/pdf/PdfAssets/Fonts',
  { defaultValue: () => fontResolver(new Map()) },
);

export type FontStack = (
  family: Resolved['fontFamily'],
  weight: number | undefined,
  style: string | undefined,
) => ReadonlyArray<Font>;

const builtIn = fontResolver(new Map());

const currency = /(?![$¢-¥€])\p{Sc}/u;

function hasCurrency(nodes: ReadonlyArray<Renderer.ServerNode>): boolean {
  return nodes.some((node) =>
    node._tag === 'Text' ? currency.test(node.text) : hasCurrency(node.children),
  );
}

export interface FontLoader {
  readonly stack: FontStack;
  readonly loadFor: (nodes: ReadonlyArray<Renderer.ServerNode>) => Effect.Effect<void>;
}

export const makeFontLoader: Effect.Effect<FontLoader> = Fonts.pipe(
  Effect.map((resolveFont): FontLoader => {
    let symbols: ReadonlyMap<Font, Font> = new Map();
    const load = Effect.promise(() => import('./symbols.ts')).pipe(
      Effect.map(({ symbolFonts }) => {
        symbols = symbolFonts;
      }),
    );
    return {
      stack: (family = 'Helvetica', weight, style) => {
        const named = typeof family === 'string' ? [family] : family;
        const fonts = named.map((name) => resolveFont(name, weight, style));
        const helvetica = resolveFont('Helvetica', weight, style);
        return [
          ...fonts,
          ...[...fonts, builtIn('Helvetica', weight, style)].flatMap(
            (font) => symbols.get(font) ?? [],
          ),
          helvetica,
        ];
      },
      loadFor: (nodes) => (hasCurrency(nodes) ? load : Effect.void),
    };
  }),
);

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
