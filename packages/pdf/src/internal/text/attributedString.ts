// Ported from react-pdf's textkit (packages/textkit/src/attributedString), MIT License,
// Copyright (c) 2017-present Diego Muracciole.

import type { Color } from '../style/color.ts';
import * as Run from './run.ts';

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface DecorationLine {
  readonly rect: Rect;
  readonly opacity: number | undefined;
  readonly color: Color | undefined;
  readonly style: string;
}

export interface Syllable {
  readonly string: string;
  readonly hyphen: '-' | null;
}

export interface AttributedString {
  readonly string: string;
  readonly runs: ReadonlyArray<Run.Run>;
  readonly syllables?: ReadonlyArray<Syllable> | undefined;
}

export interface Placed extends AttributedString {
  readonly box: Rect;
}

export interface Overflowed extends Placed {
  readonly overflowLeft: number;
  readonly overflowRight: number;
}

export interface TextLine extends Overflowed {
  readonly runs: ReadonlyArray<Run.MeasuredRun>;
  readonly decorationLines: ReadonlyArray<DecorationLine>;
  readonly xAdvance: number;
  readonly ascent: number;
  readonly descent: number;
  readonly height: number;
}

export interface Fragment {
  readonly string: string;
  readonly attributes: Run.Attributes;
}

export function fromFragments(fragments: ReadonlyArray<Fragment>): AttributedString {
  let offset = 0;
  const runs = fragments.map((fragment) => {
    const start = offset;
    offset += fragment.string.length;
    return Run.run(start, offset, fragment.attributes);
  });
  return { string: fragments.map((fragment) => fragment.string).join(''), runs };
}

export function length({ runs }: AttributedString) {
  return (runs.at(-1)?.end ?? 0) - (runs[0]?.start ?? 0);
}

export function slice<T extends AttributedString>(start: number, end: number, target: T): T {
  if (target.string.length === 0) {
    return target;
  }
  const filtered = Run.filter(start, end, target.runs);
  const runs = filtered.map((run, index) => {
    const first = index === 0;
    const last = !first && index === filtered.length - 1;
    const sliced = first
      ? Run.slice(start - run.start, end - run.start, run)
      : last
        ? Run.slice(0, end - run.start, run)
        : run;
    return Run.subtract(start, sliced);
  });
  return { ...target, string: target.string.slice(start, end), runs };
}

export function advanceWidth({ runs }: AttributedString) {
  return runs.reduce((total, run) => total + Run.advanceWidth(run), 0);
}

export function advanceWidthBetween(start: number, end: number, target: AttributedString) {
  return Run.filter(start, end, target.runs).reduce(
    (total, run) => total + Run.advanceWidthBetween(start, end, run),
    0,
  );
}

export function height({ runs }: AttributedString) {
  return runs.reduce((highest, run) => Math.max(highest, Run.height(run)), 0);
}

export function ascent({ runs }: AttributedString) {
  return runs.reduce((highest, run) => Math.max(highest, Run.ascent(run)), 0);
}

function append(codePoint: number, target: AttributedString): AttributedString {
  const last = target.runs.at(-1) ?? Run.emptyRun();
  return {
    ...target,
    string: target.string + String.fromCodePoint(codePoint),
    runs: [...target.runs.slice(0, -1), Run.append(codePoint, last)],
  };
}

export function appendGlyph<T extends AttributedString>(
  glyph: Parameters<typeof Run.appendGlyph>[0],
  target: T,
): T {
  const last = target.runs.at(-1) ?? Run.emptyRun();
  return {
    ...target,
    string: target.string + String.fromCodePoint(...(glyph?.codePoints ?? [])),
    runs: [...target.runs.slice(0, -1), Run.appendGlyph(glyph, last)],
  };
}

export function insertGlyph(
  index: number,
  codePoint: number,
  target: AttributedString,
): AttributedString {
  const runIndex = Run.runIndexAt(index, target.runs);
  if (runIndex === -1) {
    return append(codePoint, target);
  }
  return {
    ...target,
    string:
      target.string.slice(0, index) + String.fromCodePoint(codePoint) + target.string.slice(index),
    runs: target.runs.map((run, at) =>
      at === runIndex
        ? Run.insert(index - run.start, codePoint, run)
        : at > runIndex
          ? Run.add(1, run)
          : run,
    ),
  };
}

export function dropLast<T extends AttributedString>(target: T): T {
  return {
    ...target,
    string: target.string.slice(0, -1),
    runs: target.runs.map((run, index) =>
      index === target.runs.length - 1 ? Run.dropLast(run) : run,
    ),
  };
}

export function trim<T extends AttributedString>(target: T): T {
  const start = target.string.search(/\S/u);
  let end = -1;
  for (let index = target.string.length - 1; index >= 0; index -= 1) {
    if (/\S/u.test(target.string[index] ?? '')) {
      end = index;
      break;
    }
  }
  return slice(start, end + 1, target);
}

export function leadingOffset({ runs }: AttributedString) {
  let offset = 0;
  for (const run of runs) {
    offset += Run.leadingOffset(run);
    if (!Run.isWhiteSpace(run)) {
      break;
    }
  }
  return offset;
}

export function trailingOffset({ runs }: AttributedString) {
  let offset = 0;
  for (const run of runs.toReversed()) {
    offset += Run.trailingOffset(run);
    if (!Run.isWhiteSpace(run)) {
      break;
    }
  }
  return offset;
}
