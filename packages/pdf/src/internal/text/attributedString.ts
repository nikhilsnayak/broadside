// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/textkit/src/attributedString, packages/textkit/src/run

import type { Color } from '../style/color.ts';
import * as Run from './run.ts';
import * as SliceRun from './sliceRun.ts';

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface Fragment {
  readonly string: string;
  readonly attributes: Run.TextStyle;
}

export interface AttributedString {
  readonly string: string;
  readonly runs: ReadonlyArray<Run.Run>;
}

export interface PlacedLine extends AttributedString {
  readonly box: Rect;
}

export interface DecorationLine {
  readonly rect: Rect;
  readonly opacity: number | undefined;
  readonly color: Color;
  readonly style: string;
}

export interface TextLine extends PlacedLine {
  readonly runs: ReadonlyArray<Run.MeasuredRun>;
  readonly decorationLines: ReadonlyArray<DecorationLine>;
  readonly overflowRight: number;
  readonly xAdvance: number;
  readonly ascent: number;
}

export function advanceWidth({ runs }: AttributedString) {
  return runs.reduce((total, run) => total + Run.advanceWidth(run), 0);
}

export function advanceWidthBetween(start: number, end: number, { runs }: AttributedString) {
  return Run.runsBetween(start, end, runs).reduce(
    (total, run) => total + SliceRun.advanceWidthBetween(start, end, run),
    0,
  );
}

export function height({ runs }: AttributedString) {
  return runs.reduce((highest, run) => Math.max(highest, Run.height(run)), 0);
}

export function ascent({ runs }: AttributedString) {
  return runs.reduce((highest, run) => Math.max(highest, Run.ascent(run)), 0);
}

function edgeSpace(runs: ReadonlyArray<Run.Run>, spaceIn: (run: Run.Run) => number) {
  let space = 0;
  for (const run of runs) {
    space += spaceIn(run);
    if (!Run.isWhiteSpace(run)) {
      break;
    }
  }
  return space;
}

export function leadingSpace({ runs }: AttributedString) {
  return edgeSpace(runs, Run.leadingSpace);
}

export function trailingSpace({ runs }: AttributedString) {
  return edgeSpace(runs.toReversed(), Run.trailingSpace);
}

export function slice<T extends AttributedString>(start: number, end: number, text: T): T {
  if (text.string === '') {
    return text;
  }
  const runs = Run.runsBetween(start, end, text.runs).map((run) => {
    const sliced = SliceRun.sliceRun(Math.max(0, start - run.start), end - run.start, run);
    return { ...sliced, start: sliced.start - start, end: sliced.end - start };
  });
  return { ...text, string: text.string.slice(start, end), runs };
}

export function trim<T extends AttributedString>(text: T): T {
  return slice(text.string.search(/\S/u), text.string.trimEnd().length, text);
}

function mapLastRun<T extends AttributedString>(text: T, change: (run: Run.Run) => Run.Run): T {
  return {
    ...text,
    runs: [...text.runs.slice(0, -1), ...text.runs.slice(-1).map(change)],
  };
}

export function dropLast<T extends AttributedString>(text: T): T {
  return {
    ...mapLastRun(text, (run) => SliceRun.sliceRun(0, run.end - run.start - 1, run)),
    string: text.string.slice(0, -1),
  };
}

export function append<T extends AttributedString>(codePoint: number, text: T): T {
  return {
    ...mapLastRun(text, (run) => {
      const font = run.attributes.font;
      return SliceRun.appendGlyph(font.glyph(font.code(codePoint)), run);
    }),
    string: text.string + String.fromCodePoint(codePoint),
  };
}
