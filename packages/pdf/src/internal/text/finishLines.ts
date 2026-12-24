// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/textkit/src/engines/textDecoration/index.ts,
//   packages/textkit/src/layout/finalizeFragments.ts

import * as AttributedString from './attributedString.ts';
import { justify } from './justify.ts';
import * as Run from './run.ts';

type PlacedLine = AttributedString.PlacedLine;
type DecorationLine = AttributedString.DecorationLine;
type TextLine = AttributedString.TextLine;

export function alignFactor(align: string | undefined) {
  switch (align) {
    case 'center':
      return 0.5;
    case 'right':
      return 1;
    default:
      return 0;
  }
}

function alignLine(line: PlacedLine, align: string | undefined): PlacedLine {
  const { box } = line;
  const width = AttributedString.advanceWidth(line);
  const x = box.x + Math.max(0, box.width - width) * alignFactor(align);
  const aligned = { ...line, box: { ...box, x } };
  return align === 'justify' || width > box.width
    ? { ...aligned, runs: justify(aligned) }
    : aligned;
}

interface TextSpan {
  readonly left: number;
  readonly right: number;
  readonly ascent: number;
}

function decorationLines(
  runs: ReadonlyArray<Run.MeasuredRun>,
  { left, right, ascent }: TextSpan,
): ReadonlyArray<DecorationLine> {
  const lines: Array<DecorationLine> = [];
  let x = left;
  for (const run of runs) {
    const { fontSize, opacity, decorationColor, decorationStyle, underline, strike } =
      run.attributes;
    const width = Math.min(right - x, run.xAdvance);
    const height = Math.max(0.5, Math.floor(fontSize / 12));
    const decoration = { opacity, color: decorationColor, style: decorationStyle };
    if (underline) {
      lines.push({ ...decoration, rect: { x, y: ascent + height * 2, width, height } });
    }
    if (strike) {
      lines.push({ ...decoration, rect: { x, y: ascent - run.ascent / 3, width, height } });
    }
    x += width;
  }
  return lines;
}

function withoutNewline(line: PlacedLine) {
  return line.string.endsWith('\n') ? AttributedString.dropLast(line) : line;
}

function finishLine(placed: PlacedLine, align: string | undefined): TextLine {
  const overflowLeft = AttributedString.leadingSpace(placed);
  const overflowRight = AttributedString.trailingSpace(placed);
  const box = {
    ...placed.box,
    x: placed.box.x - overflowLeft,
    width: placed.box.width + overflowLeft + overflowRight,
  };
  const line = alignLine({ ...placed, box }, align);
  const xAdvance = AttributedString.advanceWidth(line);
  const ascent = AttributedString.ascent(line);
  const runs = line.runs.map((run) => ({
    ...run,
    xAdvance: Run.advanceWidth(run),
    height: Run.height(run),
    ascent: Run.ascent(run),
    descent: Run.descent(run),
  }));
  const span = { left: overflowLeft, right: xAdvance - overflowRight, ascent };
  return {
    ...line,
    runs,
    decorationLines: decorationLines(runs, span),
    overflowRight,
    xAdvance,
    ascent,
  };
}

export function finishLines(lines: ReadonlyArray<PlacedLine>): ReadonlyArray<TextLine> {
  return lines.map((line, index) => {
    const align = line.runs[0]?.attributes.align;
    const isLast = index === lines.length - 1;
    return finishLine(withoutNewline(line), isLast && align === 'justify' ? 'left' : align);
  });
}
