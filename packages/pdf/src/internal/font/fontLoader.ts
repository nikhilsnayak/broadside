import * as Context from 'effect/Context';
import * as Effect from 'effect/Effect';
import type { Renderer } from 'effect/ui';

import type { ResolvedStyle } from '../style/resolvedStyle.ts';
import type { Font } from './font.ts';
import { type ResolveFont, fontResolver } from './resolveFont.ts';

export const Fonts: Context.Reference<ResolveFont> = Context.Reference<ResolveFont>(
  '@broadside/pdf/PdfAssets/Fonts',
  { defaultValue: () => fontResolver(new Map()) },
);

export type FontStack = (
  family: ResolvedStyle['fontFamily'],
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
