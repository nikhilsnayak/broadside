// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/textkit/src/glyph-indices/append.ts, packages/textkit/src/glyph/slice.ts,
//   packages/textkit/src/run, packages/textkit/src/string-indices/append.ts,
//   packages/textkit/src/utils/normalize.ts

import type { Glyph, Position } from '../font/font.ts';
import { type Run, scale, sumAdvances } from './run.ts';

function lastGlyphAt(character: number, { characterAtGlyph }: Run) {
  const lastCharacter = characterAtGlyph.at(-1);
  if (lastCharacter !== undefined && character > lastCharacter) {
    return characterAtGlyph.length;
  }
  let low = 0;
  let high = characterAtGlyph.length - 1;
  let found = character;
  while (low <= high) {
    const middle = (low + high) >> 1;
    if ((characterAtGlyph[middle] ?? 0) <= character) {
      found = middle;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }
  return found;
}

function firstGlyphAt(character: number, run: Run) {
  const { characterAtGlyph } = run;
  let glyph = lastGlyphAt(character, run);
  while (
    glyph > 0 &&
    glyph < characterAtGlyph.length &&
    characterAtGlyph[glyph - 1] === characterAtGlyph[glyph]
  ) {
    glyph -= 1;
  }
  return glyph;
}

function offsetInLigature(character: number, { glyphAtCharacter }: Run) {
  const glyph = glyphAtCharacter[character];
  if (glyph === undefined) {
    return 0;
  }
  let first = character;
  while (first > 0 && glyphAtCharacter[first - 1] === glyph) {
    first -= 1;
  }
  return character - first;
}

function shapeAlone(codePoints: ReadonlyArray<number>, run: Run): ReadonlyArray<Glyph> {
  return codePoints.length === 0
    ? []
    : run.attributes.font.layout(String.fromCodePoint(...codePoints)).glyphs;
}

function positionOf({ advanceWidth }: Glyph, run: Run): Position {
  return {
    xAdvance: advanceWidth * scale(run),
    yAdvance: 0,
    xOffset: 0,
    yOffset: 0,
    advanceWidth,
  };
}

function rebaseToZero(indices: ReadonlyArray<number>): ReadonlyArray<number> {
  const [first = 0] = indices;
  return indices.map((index) => index - first);
}

export function sliceRun(start: number, end: number, run: Run): Run {
  const { glyphs, positions, characterAtGlyph } = run;
  const first = firstGlyphAt(start, run);
  const last = lastGlyphAt(end - 1, run);
  const firstCharacter = characterAtGlyph[first] ?? 0;
  const lastCharacter = characterAtGlyph[last] ?? 0;

  const startOffset = offsetInLigature(start, run);
  const endOffset = offsetInLigature(end, run);
  const startGlyphs =
    startOffset === 0 ? [] : shapeAlone(glyphs[first]?.codePoints.slice(startOffset) ?? [], run);
  const endGlyphs = shapeAlone(glyphs[last]?.codePoints.slice(0, endOffset) ?? [], run);

  const firstStartsBefore = (characterAtGlyph[first] ?? first) < start;
  const wholeStart = startOffset > 0 || firstStartsBefore ? first + 1 : first;
  const wholeEnd = endOffset > 0 ? last : last + 1;

  return {
    ...run,
    start: Math.max(run.start + start, 0),
    end: Math.max(Math.min(run.end, run.start + end), 0),
    glyphs: [...startGlyphs, ...glyphs.slice(wholeStart, wholeEnd), ...endGlyphs],
    positions: [
      ...startGlyphs.map((glyph) => positionOf(glyph, run)),
      ...positions.slice(wholeStart, wholeEnd),
      ...endGlyphs.map((glyph) => positionOf(glyph, run)),
    ],
    glyphAtCharacter: rebaseToZero(run.glyphAtCharacter.slice(start, end)),
    characterAtGlyph: [
      ...startGlyphs.map((_, index) => firstCharacter - start + startOffset + index),
      ...characterAtGlyph.slice(wholeStart, wholeEnd).map((character) => character - start),
      ...endGlyphs.map((_, index) => lastCharacter - start + index),
    ],
  };
}

export function appendGlyph(glyph: Glyph, run: Run): Run {
  const index = (run.glyphAtCharacter.at(-1) ?? -1) + 1;
  return {
    ...run,
    end: run.end + glyph.codePoints.length,
    glyphs: [...run.glyphs, glyph],
    positions: [...run.positions, positionOf(glyph, run)],
    glyphAtCharacter: [...run.glyphAtCharacter, ...glyph.codePoints.map(() => index)],
    characterAtGlyph: [...run.characterAtGlyph, run.glyphAtCharacter.length],
  };
}

export function advanceWidthBetween(start: number, end: number, run: Run) {
  const first = Math.max(0, firstGlyphAt(start - run.start, run));
  const last = Math.max(0, firstGlyphAt(end - run.start, run));
  return sumAdvances(run.positions.slice(first, last));
}
