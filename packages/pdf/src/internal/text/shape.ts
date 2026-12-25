// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/textkit/src/attributedString/fromFragments.ts,
//   packages/textkit/src/glyph-indices/resolve.ts, packages/textkit/src/layout/generateGlyphs.ts,
//   packages/textkit/src/layout/resolveAttachments.ts,
//   packages/textkit/src/layout/resolveYOffset.ts, packages/textkit/src/layout/verticalAlign.ts,
//   packages/textkit/src/string-indices/resolve.ts

import type { Glyph, Position } from '../font/font.ts';
import type { AttributedString } from './attributedString.ts';
import type { Item } from './itemize.ts';
import { glyphText, isMarkGlyph, objectReplacementCode } from './run.ts';

function baselineShift(verticalAlign: string | undefined) {
  switch (verticalAlign) {
    case 'sub':
      return -200;
    case 'super':
      return 400;
    default:
      return 0;
  }
}

function glyphAtCharacter(glyphs: ReadonlyArray<Glyph>): ReadonlyArray<number> {
  return glyphs.flatMap((glyph, index) =>
    Array.from({ length: glyphText(glyph).length }, () => index),
  );
}

function characterAtGlyph(glyphs: ReadonlyArray<Glyph>): ReadonlyArray<number> {
  const characters: Array<number> = [];
  let next = 0;
  for (const glyph of glyphs) {
    const { length } = glyphText(glyph);
    characters.push(length === 0 ? (characters.at(-1) ?? 0) : next);
    next += length;
  }
  return characters;
}

function shapeItem({ string, attributes }: Item) {
  const { attachment, characterSpacing, font, fontSize, verticalAlign } = attributes;
  const { glyphs, positions } = font.layout(string);
  const scale = fontSize / font.unitsPerEm;
  const thousandths = 1000 / font.unitsPerEm;
  const shift = baselineShift(verticalAlign);

  const xAdvanceOf = (position: Position, index: number) => {
    if (attachment?.width && glyphs[index]?.codePoints.includes(objectReplacementCode)) {
      return attachment.width;
    }
    const next = glyphs[index + 1];
    const spacing = next !== undefined && isMarkGlyph(next) ? 0 : characterSpacing;
    return position.xAdvance * scale + spacing;
  };

  return {
    glyphs,
    positions: positions.map((position, index) => ({
      xAdvance: xAdvanceOf(position, index),
      yAdvance: position.yAdvance * scale,
      xOffset: position.xOffset * thousandths,
      yOffset: position.yOffset * thousandths + shift,
      advanceWidth: position.advanceWidth,
    })),
    glyphAtCharacter: glyphAtCharacter(glyphs),
    characterAtGlyph: characterAtGlyph(glyphs),
  };
}

export function shape(items: ReadonlyArray<Item>): AttributedString {
  let end = 0;
  const runs = items.map((item) => {
    const start = end;
    end += item.string.length;
    return { start, end, attributes: item.attributes, ...shapeItem(item) };
  });
  return { string: items.map(({ string }) => string).join(''), runs };
}
