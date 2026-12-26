// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/textkit/src/engines/linebreaker

import { type AttributedString, advanceWidth, slice } from './attributedString.ts';
import type { Syllable } from './syllables.ts';

export const infinity = 10000;

export interface Extent {
  readonly width: number;
  readonly stretch: number;
  readonly shrink: number;
}

interface Box {
  readonly type: 'box';
  readonly end: number;
  readonly width: number;
}

interface Glue extends Extent {
  readonly type: 'glue';
  readonly end: number;
}

interface Penalty {
  readonly type: 'penalty';
  readonly end: number;
  readonly width: number;
  readonly penalty: number;
  readonly flagged: boolean;
}

export type BreakNode = Box | Glue | Penalty;

export function breakNodes(
  text: AttributedString,
  syllables: ReadonlyArray<Syllable>,
  hyphenationPenalty: number,
): ReadonlyArray<BreakNode> {
  const nodes: Array<BreakNode> = [];
  let end = 0;
  for (const [index, { string, hyphen }] of syllables.entries()) {
    const start = end;
    end += string.length;
    const width = advanceWidth(slice(start, end, text));
    if (string.trim() === '') {
      nodes.push({ type: 'glue', end, width, stretch: (width * 3) / 6, shrink: (width * 3) / 9 });
      continue;
    }
    nodes.push({ type: 'box', end, width });
    const next = syllables[index + 1];
    if (next === undefined || next.string === ' ') {
      continue;
    }
    nodes.push(
      hyphen
        ? { type: 'penalty', end, width: 5, penalty: hyphenationPenalty, flagged: true }
        : { type: 'penalty', end, width: 0, penalty: 0, flagged: false },
    );
  }
  nodes.push(
    { type: 'glue', end, width: 0, stretch: infinity, shrink: 0 },
    { type: 'penalty', end, width: 0, penalty: -infinity, flagged: true },
  );
  return nodes;
}

export function addNode(extent: Extent, node: BreakNode): Extent {
  switch (node.type) {
    case 'box':
      return { ...extent, width: extent.width + node.width };
    case 'glue':
      return {
        width: extent.width + node.width,
        stretch: extent.stretch + node.stretch,
        shrink: extent.shrink + node.shrink,
      };
    case 'penalty':
      return extent;
  }
}

export function lengthOfLine(line: number, lineLengths: ReadonlyArray<number>) {
  return lineLengths[Math.min(line, lineLengths.length - 1)] ?? 0;
}
