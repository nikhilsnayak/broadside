// Ported from react-pdf's textkit (packages/textkit/src: run, glyph, string-indices,
// glyph-indices, positions, utils), MIT License, Copyright (c) 2017-present Diego Muracciole.

import type { Font, Glyph, Position } from '../font/font.ts';
import type { LoadedImage } from '../image/loadedImage.ts';
import type { Color } from '../style/color.ts';

export const objectReplacementCode = 0xfffc;

export const objectReplacement = String.fromCodePoint(objectReplacementCode);

export interface Attachment {
  readonly width: number;
  readonly height: number;
  readonly image: LoadedImage;
}

export interface Attributes {
  readonly align?: string | undefined;
  readonly attachment?: Attachment | null | undefined;
  readonly alignLastLine?: string | undefined;
  readonly backgroundColor?: Color | null | undefined;
  readonly characterSpacing?: number | undefined;
  readonly color?: Color | undefined;
  readonly font?: ReadonlyArray<Font> | undefined;
  readonly fontSize?: number | undefined;
  readonly indent?: number | undefined;
  readonly lineHeight?: number | null | undefined;
  readonly link?: string | undefined;
  readonly opacity?: number | undefined;
  readonly scale?: number | undefined;
  readonly script?: string | null | undefined;
  readonly strike?: boolean | undefined;
  readonly strikeColor?: Color | undefined;
  readonly strikeStyle?: string | undefined;
  readonly underline?: boolean | undefined;
  readonly underlineColor?: Color | undefined;
  readonly underlineStyle?: string | undefined;
  readonly verticalAlign?: string | null | undefined;
  readonly yOffset?: number | undefined;
}

export interface Run {
  readonly start: number;
  readonly end: number;
  readonly attributes: Attributes;
  readonly glyphs: ReadonlyArray<Glyph>;
  readonly positions: ReadonlyArray<Position>;
  readonly stringIndices: ReadonlyArray<number>;
  readonly glyphIndices: ReadonlyArray<number>;
}

export interface MeasuredRun extends Run {
  readonly xAdvance: number;
  readonly height: number;
  readonly ascent: number;
  readonly descent: number;
}

export function run(start: number, end: number, attributes: Attributes): Run {
  return {
    start,
    end,
    attributes,
    glyphs: [],
    positions: [],
    stringIndices: [],
    glyphIndices: [],
  };
}

export function emptyRun(): Run {
  return run(0, 0, {});
}

function length(target: Run) {
  return target.end - target.start;
}

export function add(index: number, target: Run): Run {
  return {
    ...target,
    start: target.start + index,
    end: target.end + index,
  };
}

export function subtract(index: number, target: Run): Run {
  return add(-index, target);
}

export function fontOf(target: Run): Font | undefined {
  return target.attributes.font?.[0];
}

export function scale(target: Run) {
  if (target.attributes.scale) {
    return target.attributes.scale;
  }
  const unitsPerEm = fontOf(target)?.unitsPerEm;
  return unitsPerEm ? (target.attributes.fontSize || 12) / unitsPerEm : 0;
}

export function ascent(target: Run) {
  return Math.max(
    target.attributes.attachment?.height || 0,
    (fontOf(target)?.ascent || 0) * scale(target),
  );
}

export function descent(target: Run) {
  return scale(target) * (fontOf(target)?.descent || 0);
}

function lineGap(target: Run) {
  return (fontOf(target)?.lineGap || 0) * scale(target);
}

export function height(target: Run) {
  return target.attributes.lineHeight || lineGap(target) + ascent(target) - descent(target);
}

function sumAdvances(positions: ReadonlyArray<Position>) {
  return positions.reduce((total, position) => total + (position.xAdvance || 0), 0);
}

export function advanceWidth(target: Run) {
  return sumAdvances(target.positions);
}

function normalize(indices: ReadonlyArray<number>): ReadonlyArray<number> {
  const [first] = indices;
  return first === undefined ? [] : indices.map((value) => value - first);
}

export function resolveStringIndices(glyphs: ReadonlyArray<Glyph>): ReadonlyArray<number> {
  return glyphs.flatMap((glyph, index) => glyph.codePoints.map(() => index));
}

export function resolveGlyphIndices(glyphs: ReadonlyArray<Glyph>): ReadonlyArray<number> {
  const result: Array<number> = [];
  let current = 0;
  for (const [index, glyph] of glyphs.entries()) {
    const count = glyph.codePoints.length;
    result.push(count === 0 ? (result[index - 1] ?? 0) : current);
    current += count;
  }
  return result;
}

function glyphIndexAt(index: number, target: Run) {
  const indices = target.glyphIndices;
  const lastIndex = indices.at(-1);
  if (lastIndex !== undefined && index > lastIndex) {
    return indices.length;
  }
  let low = 0;
  let high = indices.length - 1;
  let result = index;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if ((indices[mid] ?? 0) <= index) {
      result = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return result;
}

function firstGlyphIndexAt(index: number, target: Run) {
  const indices = target.glyphIndices;
  let result = glyphIndexAt(index, target);
  while (result > 0 && result < indices.length && indices[result - 1] === indices[result]) {
    result -= 1;
  }
  return result;
}

function offset(index: number, target: Run) {
  const value = target.stringIndices[index];
  if (value === undefined) {
    return 0;
  }
  let result = 0;
  for (let at = index - 1; at >= 0 && target.stringIndices[at] === value; at -= 1) {
    result += 1;
  }
  return result;
}

function sliceGlyph(
  start: number,
  end: number,
  font: Font | undefined,
  glyph: Glyph | undefined,
): ReadonlyArray<Glyph> {
  if (glyph === undefined || start === end) {
    return [];
  }
  if ((start === 0 && end === glyph.codePoints.length) || font === undefined) {
    return [glyph];
  }
  return font.layout(String.fromCodePoint(...glyph.codePoints.slice(start, end))).glyphs;
}

function glyphPosition(runScale: number) {
  return (glyph: Glyph): Position => ({
    xAdvance: glyph.advanceWidth * runScale,
    yAdvance: 0,
    xOffset: 0,
    yOffset: 0,
    advanceWidth: glyph.advanceWidth,
  });
}

export function slice(start: number, end: number, target: Run): Run {
  const runScale = scale(target);
  const font = fontOf(target);
  const startIndex = firstGlyphIndexAt(start, target);
  const endIndex = glyphIndexAt(end - 1, target);
  const startOffset = offset(start, target);
  const startGlyphs =
    startOffset > 0 ? sliceGlyph(startOffset, Infinity, font, target.glyphs[startIndex]) : [];
  const endOffset = offset(end, target);
  const endGlyphs = sliceGlyph(0, endOffset, font, target.glyphs[endIndex]);
  const startGlyphCovers = (target.glyphIndices[startIndex] ?? startIndex) >= start;
  const sliceStart = startIndex + (startOffset > 0 || !startGlyphCovers ? 1 : 0);
  const sliceEnd = endIndex + 1 - Math.min(1, endOffset);
  const position = glyphPosition(runScale);
  return {
    ...target,
    start: Math.max(target.start + start, 0),
    end: Math.max(Math.min(target.end, target.start + end), 0),
    stringIndices: normalize(target.stringIndices.slice(start, end)),
    glyphIndices: [
      ...startGlyphs.map(
        (_, index) => (target.glyphIndices[startIndex] ?? 0) - start + startOffset + index,
      ),
      ...target.glyphIndices.slice(sliceStart, sliceEnd).map((value) => value - start),
      ...endGlyphs.map((_, index) => (target.glyphIndices[endIndex] ?? 0) - start + index),
    ],
    glyphs: [...startGlyphs, ...target.glyphs.slice(sliceStart, sliceEnd), ...endGlyphs],
    positions: [
      ...startGlyphs.map(position),
      ...target.positions.slice(sliceStart, sliceEnd),
      ...endGlyphs.map(position),
    ],
  };
}

export function dropLast(target: Run) {
  return slice(0, target.end - target.start - 1, target);
}

export function appendGlyph(glyph: Glyph | undefined, target: Run): Run {
  if (glyph === undefined) {
    return target;
  }
  const lastIndex = target.stringIndices.at(-1);
  const value = lastIndex === undefined ? 0 : lastIndex + 1;
  return {
    ...target,
    end: target.end + glyph.codePoints.length,
    glyphs: [...target.glyphs, glyph],
    stringIndices: [...target.stringIndices, ...glyph.codePoints.map(() => value)],
    glyphIndices: [...target.glyphIndices, target.stringIndices.length],
    positions: [
      ...target.positions,
      {
        xAdvance: glyph.advanceWidth * scale(target),
        yAdvance: 0,
        xOffset: 0,
        yOffset: 0,
        advanceWidth: glyph.advanceWidth,
      },
    ],
  };
}

export function append(codePoint: number, target: Run): Run {
  return appendGlyph(fontOf(target)?.glyph(codePoint), target);
}

function concat(a: Run, b: Run): Run {
  const lastIndex = a.stringIndices.at(-1) || 0;
  return {
    ...a,
    end: a.end + length(b),
    glyphs: [...a.glyphs, ...b.glyphs],
    positions: [...a.positions, ...b.positions],
    attributes: { ...a.attributes, ...b.attributes },
    stringIndices: normalize([
      ...a.stringIndices,
      ...b.stringIndices.map((index) => index + lastIndex + 1),
    ]),
    glyphIndices: normalize([
      ...a.glyphIndices,
      ...b.glyphIndices.map((index) => index + a.stringIndices.length),
    ]),
  };
}

export function insert(index: number, codePoint: number, target: Run): Run {
  const glyph = fontOf(target)?.glyph(codePoint);
  if (glyph === undefined) {
    return target;
  }
  return concat(appendGlyph(glyph, slice(0, index, target)), slice(index, Infinity, target));
}

export function advanceWidthBetween(start: number, end: number, target: Run) {
  const from = Math.max(0, firstGlyphIndexAt(start - target.start, target));
  const to = Math.max(0, firstGlyphIndexAt(end - target.start, target));
  return sumAdvances(target.positions.slice(from, to));
}

export function isWhiteSpaceGlyph(glyph: Glyph | undefined) {
  return glyph?.codePoints.includes(32) ?? false;
}

const nonSpacing = /^[\p{Mn}\p{Me}]+$/u;

export function isMarkGlyph(glyph: Glyph | undefined) {
  return glyph !== undefined && nonSpacing.test(String.fromCodePoint(...glyph.codePoints));
}

export function isWhiteSpace(target: Run) {
  return target.glyphs.length > 0 && target.glyphs.every(isWhiteSpaceGlyph);
}

export function leadingOffset(target: Run) {
  const leading = target.glyphs.findIndex((glyph) => !isWhiteSpaceGlyph(glyph));
  return sumAdvances(leading === -1 ? target.positions : target.positions.slice(0, leading));
}

export function trailingOffset(target: Run) {
  const glyphs = target.glyphs.toReversed();
  const positions = target.positions.toReversed();
  const trailing = glyphs.findIndex((glyph) => !isWhiteSpaceGlyph(glyph));
  return sumAdvances(trailing === -1 ? positions : positions.slice(0, trailing));
}

export function runIndexAt(index: number, runs: ReadonlyArray<Run>) {
  return runs.findIndex((target) => target.start <= index && index < target.end);
}

export function filter(start: number, end: number, runs: ReadonlyArray<Run>) {
  const startIndex = runIndexAt(start, runs);
  const endIndex = Math.max(runIndexAt(end - 1, runs), startIndex);
  return runs.slice(startIndex, endIndex + 1);
}

type Point = readonly ['start' | 'end', number, Attributes, number];

function flattenEmpty(runs: ReadonlyArray<Run>): ReadonlyArray<Run> {
  const groups: Array<Array<Run>> = [];
  for (const target of runs) {
    (groups[target.start] ??= []).push(target);
  }
  return groups
    .filter((group) => group !== undefined)
    .map((group) =>
      group.reduce<Run>(
        (merged, target) => ({
          ...target,
          attributes: { ...merged.attributes, ...target.attributes },
        }),
        emptyRun(),
      ),
    );
}

function flattenRegular(runs: ReadonlyArray<Run>): ReadonlyArray<Run> {
  const points: Array<Point> = runs
    .flatMap((target, index): ReadonlyArray<Point> => [
      ['start', target.start, target.attributes, index],
      ['end', target.end, target.attributes, index],
    ])
    .toSorted((a, b) => a[1] - b[1] || a[3] - b[3]);
  const result: Array<Run> = [];
  const stack: Array<Attributes> = [];
  let start = -1;
  for (const [type, at, attributes] of points) {
    if (start !== -1 && start < at) {
      result.push(run(start, at, Object.assign({}, ...stack) as Attributes));
    }
    if (type === 'start') {
      stack.push(attributes);
    } else {
      for (let index = 0; index < stack.length; index += 1) {
        if (stack[index] === attributes) {
          stack.splice(index, 1);
          index -= 1;
        }
      }
    }
    start = at;
  }
  return result;
}

export function flatten(runs: ReadonlyArray<Run>): ReadonlyArray<Run> {
  return [
    ...flattenEmpty(runs.filter((target) => target.start === target.end)),
    ...flattenRegular(runs.filter((target) => target.start !== target.end)),
  ].toSorted((a, b) => a.start - b.start || a.end - b.end);
}
