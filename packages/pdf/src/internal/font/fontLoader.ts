// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/text/getAttributedString.ts

import * as Context from 'effect/Context';
import * as Effect from 'effect/Effect';
import type { Renderer } from 'effect/ui';

import type { ResolvedStyle } from '../style/resolvedStyle.ts';
import type { Font } from './font.ts';
import { type ResolveFont, fontResolver } from './resolveFont.ts';

const builtIn = fontResolver(new Map());

export const Fonts: Context.Reference<ResolveFont> = Context.Reference<ResolveFont>(
  '@broadside/pdf/PdfAssets/Fonts',
  { defaultValue: () => builtIn },
);

export type FontStack = (
  family: ResolvedStyle['fontFamily'],
  weight: number | undefined,
  style: string | undefined,
) => readonly [...Array<Font>, Font];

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
    const load = Effect.promise(() => import('./symbolFonts.ts')).pipe(
      Effect.map(({ symbolFonts }) => {
        symbols = symbolFonts;
      }),
    );
    return {
      stack: (family = 'Helvetica', weight, style) => {
        const named = typeof family === 'string' ? [family] : family;
        const fonts = named.map((name) => resolveFont(name, weight, style));
        const helvetica = resolveFont('Helvetica', weight, style);
        const symbolFonts = [...fonts, builtIn('Helvetica', weight, style)].flatMap(
          (font) => symbols.get(font) ?? [],
        );
        return [...fonts, ...symbolFonts, helvetica];
      },
      loadFor: (nodes) => (hasCurrency(nodes) ? load : Effect.void),
    };
  }),
);
