// Ported from react-pdf's justification engine (packages/textkit/src/engines/justification),
// MIT License, Copyright (c) 2017-present Diego Muracciole.

import * as Run from './run.ts';
import * as AttributedString from './string.ts';

const priorities = { whitespace: 1, letter: 2 } as const;

interface Factor {
  before: number;
  after: number;
  readonly priority: number;
}

const factorsOf = (gap: number, line: AttributedString.Placed): ReadonlyArray<Factor> => {
  const grow = gap > 0;
  const char = grow ? 0.14453125 : -0.04296875;
  const whitespace = grow ? 0.5 : -0.5;
  const factors: Array<Factor> = [];
  for (const run of line.runs) {
    const start = factors.length;
    for (const [index, glyph] of run.glyphs.entries()) {
      if (Run.isWhiteSpaceGlyph(glyph)) {
        const factor = { before: whitespace, after: whitespace, priority: priorities.whitespace };
        if (index === run.glyphs.length - 1) {
          factor.before = 0;
          const previous = factors[start + index - 1];
          if (index > 0 && previous !== undefined) {
            previous.after = 0;
          }
        }
        factors.push(factor);
      } else if (
        Run.isMarkGlyph(glyph) &&
        index > 0 &&
        !Run.isWhiteSpaceGlyph(run.glyphs[index - 1])
      ) {
        const previous = factors[start + index - 1];
        factors.push({ before: 0, after: previous?.after ?? 0, priority: priorities.letter });
        if (previous !== undefined) {
          previous.after = 0;
        }
      } else {
        factors.push({ before: char, after: char, priority: priorities.letter });
      }
    }
  }
  const first = factors[0];
  const last = factors.at(-1);
  if (first !== undefined) {
    first.before = 0;
  }
  if (last !== undefined) {
    last.after = 0;
  }
  return factors;
};

const distancesOf = (gap: number, factors: ReadonlyArray<Factor>): ReadonlyArray<number> => {
  const sums = [0, 0, 0, 0];
  let total = 0;
  for (const factor of factors) {
    const sum = factor.before + factor.after;
    total += sum;
    sums[factor.priority] = (sums[factor.priority] ?? 0) + sum;
  }
  const scales = [0, 0, 0, 0];
  let highest = -1;
  let highestSum = 0;
  let remaining = gap;
  let priority = 0;
  for (; priority <= 3; priority += 1) {
    const sum = sums[priority] ?? 0;
    if (sum !== 0) {
      if (highest === -1) {
        highest = priority;
        highestSum = sum;
      }
      if (Math.abs(remaining) <= Math.abs(sum)) {
        scales[priority] = remaining / sum;
        remaining = 0;
        break;
      }
      scales[priority] = 1;
      remaining -= sum;
    } else {
      scales[priority] = sum;
    }
  }
  for (let rest = priority + 1; rest <= 3; rest += 1) {
    scales[rest] = 0;
  }
  if (remaining > 0 && highest > -1) {
    scales[highest] = (highestSum + (gap - total)) / highestSum;
  }
  return factors.map((factor, index) => {
    const next = factors[index + 1];
    return (
      factor.after * (scales[factor.priority] ?? 0) +
      (next === undefined ? 0 : next.before * (scales[next.priority] ?? 0))
    );
  });
};

export const justify = (line: AttributedString.Placed): ReadonlyArray<Run.Run> => {
  const gap = line.box.width - AttributedString.advanceWidth(line);
  if (gap === 0) {
    return line.runs;
  }
  const distances = distancesOf(gap, factorsOf(gap, line));
  let index = 0;
  return line.runs.map((run) => ({
    ...run,
    positions: run.positions.map((position) => {
      const distance = distances[index] ?? Number.NaN;
      index += 1;
      return { ...position, xAdvance: position.xAdvance + distance };
    }),
  }));
};
