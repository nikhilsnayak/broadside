// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/text/layoutText.ts, packages/textkit/src/engines/justification

import * as AttributedString from './attributedString.ts';
import * as Run from './run.ts';

const adjustmentOrder = ['whitespace', 'letter'] as const;

type Kind = (typeof adjustmentOrder)[number];

type PerKind = Record<Kind, number>;

const growth: Readonly<PerKind> = { whitespace: 0.5, letter: 0.14453125 };
const shrinkage: Readonly<PerKind> = { whitespace: -0.5, letter: -0.04296875 };

interface Factor {
  readonly kind: Kind;
  before: number;
  after: number;
}

function runFactors({ glyphs }: Run.Run, limits: Readonly<PerKind>): ReadonlyArray<Factor> {
  const factors: Array<Factor> = [];
  for (const [index, glyph] of glyphs.entries()) {
    const previous = factors.at(-1);
    if (Run.isWhiteSpaceGlyph(glyph)) {
      const endsRun = index === glyphs.length - 1;
      if (endsRun && previous !== undefined) {
        previous.after = 0;
      }
      factors.push({
        kind: 'whitespace',
        before: endsRun ? 0 : limits.whitespace,
        after: limits.whitespace,
      });
    } else if (previous?.kind === 'letter' && Run.isMarkGlyph(glyph)) {
      factors.push({ kind: 'letter', before: 0, after: previous.after });
      previous.after = 0;
    } else {
      factors.push({ kind: 'letter', before: limits.letter, after: limits.letter });
    }
  }
  return factors;
}

function lineFactors(
  runs: ReadonlyArray<Run.Run>,
  limits: Readonly<PerKind>,
): ReadonlyArray<Factor> {
  const factors = runs.flatMap((run) => runFactors(run, limits));
  const first = factors.at(0);
  const last = factors.at(-1);
  if (first !== undefined) {
    first.before = 0;
  }
  if (last !== undefined) {
    last.after = 0;
  }
  return factors;
}

function scalesFor(gap: number, factors: ReadonlyArray<Factor>): Readonly<PerKind> {
  const sums: PerKind = { whitespace: 0, letter: 0 };
  let total = 0;
  for (const { kind, before, after } of factors) {
    total += before + after;
    sums[kind] += before + after;
  }
  const scales: PerKind = { whitespace: 0, letter: 0 };
  const adjustable = adjustmentOrder.filter((kind) => sums[kind] !== 0);
  let remaining = gap;
  for (const kind of adjustable) {
    if (Math.abs(remaining) <= Math.abs(sums[kind])) {
      scales[kind] = remaining / sums[kind];
      return scales;
    }
    scales[kind] = 1;
    remaining -= sums[kind];
  }
  const [first] = adjustable;
  if (remaining > 0 && first !== undefined) {
    scales[first] = (sums[first] + (gap - total)) / sums[first];
  }
  return scales;
}

export function justify(line: AttributedString.PlacedLine): ReadonlyArray<Run.Run> {
  const gap = line.box.width - AttributedString.advanceWidth(line);
  if (gap === 0) {
    return line.runs;
  }
  const factors = lineFactors(line.runs, gap > 0 ? growth : shrinkage);
  const scales = scalesFor(gap, factors);
  const distances = factors.map(({ kind, after }, index) => {
    const next = factors[index + 1];
    return after * scales[kind] + (next === undefined ? 0 : next.before * scales[next.kind]);
  });
  let glyphsBefore = 0;
  return line.runs.map((run) => {
    const runDistances = distances.slice(glyphsBefore, glyphsBefore + run.glyphs.length);
    glyphsBefore += run.glyphs.length;
    return {
      ...run,
      positions: run.positions.map((position, index) => ({
        ...position,
        xAdvance: position.xAdvance + (runDistances[index] ?? 0),
      })),
    };
  });
}
