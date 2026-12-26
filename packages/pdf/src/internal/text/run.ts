// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/textkit/src/glyph/isWhiteSpace.ts,
//   packages/textkit/src/positions/advanceWidth.ts, packages/textkit/src/run

import type { Font, Glyph, Position } from '../font/font.ts';
import type { LoadedImage } from '../image/loadedImage.ts';
import type { Color } from '../style/color.ts';

export const objectReplacementCode = 0xfffc;

export interface Attachment {
  readonly width: number;
  readonly height: number;
  readonly image: LoadedImage;
}

export interface TextStyle {
  readonly align: string;
  readonly attachment: Attachment | undefined;
  readonly backgroundColor: Color | null | undefined;
  readonly characterSpacing: number;
  readonly color: Color;
  readonly decorationColor: Color;
  readonly decorationStyle: string;
  readonly fontSize: number;
  readonly fontStack: readonly [...Array<Font>, Font];
  readonly indent: number;
  readonly lineHeight: number | undefined;
  readonly link: string | undefined;
  readonly opacity: number | undefined;
  readonly strike: boolean;
  readonly underline: boolean;
  readonly verticalAlign: string | undefined;
}

export interface RunAttributes extends TextStyle {
  readonly font: Font;
  readonly script: string | undefined;
}

export interface Run {
  readonly start: number;
  readonly end: number;
  readonly attributes: RunAttributes;
  readonly glyphs: ReadonlyArray<Glyph>;
  readonly positions: ReadonlyArray<Position>;
  readonly glyphAtCharacter: ReadonlyArray<number>;
  readonly characterAtGlyph: ReadonlyArray<number>;
}

export interface MeasuredRun extends Run {
  readonly xAdvance: number;
  readonly height: number;
  readonly ascent: number;
  readonly descent: number;
}

export function scale(run: Run) {
  return run.attributes.fontSize / run.attributes.font.unitsPerEm;
}

export function ascent(run: Run) {
  return Math.max(run.attributes.attachment?.height ?? 0, run.attributes.font.ascent * scale(run));
}

export function descent(run: Run) {
  return run.attributes.font.descent * scale(run);
}

export function height(run: Run) {
  const lineGap = run.attributes.font.lineGap * scale(run);
  return run.attributes.lineHeight || lineGap + ascent(run) - descent(run);
}

export function sumAdvances(positions: ReadonlyArray<Position>) {
  return positions.reduce((total, position) => total + (position.xAdvance || 0), 0);
}

export function advanceWidth(run: Run) {
  return sumAdvances(run.positions);
}

export function isWhiteSpaceGlyph(glyph: Glyph) {
  return glyph.codePoints.includes(0x20);
}

export function isWhiteSpace({ glyphs }: Run) {
  return glyphs.length > 0 && glyphs.every(isWhiteSpaceGlyph);
}

function advanceBeforeText(glyphs: ReadonlyArray<Glyph>, positions: ReadonlyArray<Position>) {
  const text = glyphs.findIndex((glyph) => !isWhiteSpaceGlyph(glyph));
  return sumAdvances(text === -1 ? positions : positions.slice(0, text));
}

export function leadingSpace({ glyphs, positions }: Run) {
  return advanceBeforeText(glyphs, positions);
}

export function trailingSpace({ glyphs, positions }: Run) {
  return advanceBeforeText(glyphs.toReversed(), positions.toReversed());
}

export function glyphText(glyph: Glyph | undefined) {
  return String.fromCodePoint(...(glyph?.codePoints ?? []));
}

const marks = /^[\p{Mn}\p{Me}]+$/u;

export function isMarkGlyph(glyph: Glyph) {
  return marks.test(glyphText(glyph));
}

function runIndexAt(character: number, runs: ReadonlyArray<Run>) {
  let low = 0;
  let high = runs.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if ((runs[middle]?.end ?? 0) > character) {
      high = middle;
    } else {
      low = middle + 1;
    }
  }
  const run = runs[low];
  return run !== undefined && run.start <= character ? low : -1;
}

export function runsBetween(start: number, end: number, runs: ReadonlyArray<Run>) {
  const first = runIndexAt(start, runs);
  const last = Math.max(runIndexAt(end - 1, runs), first);
  return runs.slice(first, last + 1);
}
