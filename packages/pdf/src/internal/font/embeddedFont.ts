// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - pdfkit: lib/font/embedded.js

import type * as fontkit from 'fontkit';

import { type EmbeddableFont, embeddedProgram } from './embeddedProgram.ts';
import type { Font, Glyph } from './font.ts';

function glyphOf({ id, codePoints, advanceWidth }: fontkit.Glyph): Glyph {
  return { id, codePoints, advanceWidth };
}

export function embeddedFont(font: EmbeddableFont, family: string): Font {
  const name = font.postscriptName || family;
  return {
    ascent: font.ascent,
    ascender: (font.ascent * 1000) / font.unitsPerEm,
    descent: font.descent,
    lineGap: font.lineGap,
    unitsPerEm: font.unitsPerEm,
    hasGlyph: (codePoint) => font.hasGlyphForCodePoint(codePoint),
    code: (codePoint) => codePoint,
    glyph: (codePoint) => glyphOf(font.glyphForCodePoint(codePoint)),
    layout: (text) => {
      const run = font.layout(text, undefined, undefined, undefined, 'ltr');
      const glyphs = run.glyphs.map(glyphOf);
      return {
        glyphs,
        positions: run.positions.map(({ xAdvance, yAdvance, xOffset, yOffset }, index) => ({
          xAdvance,
          yAdvance,
          xOffset,
          yOffset,
          advanceWidth: glyphs[index]?.advanceWidth ?? 0,
        })),
      };
    },
    program: (id) => embeddedProgram(font, name, id),
  };
}
