import * as Base64 from 'effect/encoding/Base64';
import * as Result from 'effect/Result';
import { create } from 'fontkit';

import { symbols } from './data/notoSymbols.ts';
import { embeddedFont } from './embeddedFont.ts';
import type { EmbeddableFont } from './embeddedProgram.ts';
import type { Font } from './font.ts';
import { type StandardFontName, standardFont } from './standardFont.ts';

const counterparts = {
  Helvetica: 'NotoSans-Regular',
  'Helvetica-Bold': 'NotoSans-Bold',
  'Helvetica-Oblique': 'NotoSans-Italic',
  'Helvetica-BoldOblique': 'NotoSans-BoldItalic',
  'Times-Roman': 'NotoSerif-Regular',
  'Times-Bold': 'NotoSerif-Bold',
  'Times-Italic': 'NotoSerif-Italic',
  'Times-BoldItalic': 'NotoSerif-BoldItalic',
  Courier: 'NotoSansMono-Regular',
  'Courier-Bold': 'NotoSansMono-Bold',
  'Courier-Oblique': 'NotoSansMono-Regular',
  'Courier-BoldOblique': 'NotoSansMono-Bold',
} as const satisfies Record<StandardFontName, keyof typeof symbols>;

function symbolFont(name: keyof typeof symbols, { ascent, ascender, descent, lineGap }: Font) {
  return {
    ...embeddedFont(
      create(Base64.decode(symbols[name]).pipe(Result.getOrThrow)) as EmbeddableFont,
      name,
    ),
    ascent,
    ascender,
    descent,
    lineGap,
  };
}

export const symbolFonts: ReadonlyMap<Font, Font> = new Map(
  (Object.keys(counterparts) as ReadonlyArray<StandardFontName>).map((name) => {
    const font = standardFont(name);
    return [font, symbolFont(counterparts[name], font)];
  }),
);
