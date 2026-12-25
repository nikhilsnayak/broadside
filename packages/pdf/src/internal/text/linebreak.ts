// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/textkit/src/engines/linebreaker/index.ts

import * as AttributedString from './attributedString.ts';
import { bestFit } from './bestFit.ts';
import { type BreakNode, breakNodes } from './breakNodes.ts';
import { knuthPlass } from './knuthPlass.ts';
import type { Syllable } from './syllables.ts';

export interface SyllabifiedText extends AttributedString.AttributedString {
  readonly syllables: ReadonlyArray<Syllable>;
}

const hyphen = 0x2d;

const loosestTolerance = 54;

function hasWideWord(nodes: ReadonlyArray<BreakNode>, lineLengths: ReadonlyArray<number>) {
  return nodes.some(
    ({ type, width }) => type === 'box' && lineLengths.every((length) => width > length),
  );
}

function breakPositions(nodes: ReadonlyArray<BreakNode>, lineLengths: ReadonlyArray<number>) {
  const positionsWithin = (tolerance: number) => knuthPlass({ nodes, lineLengths, tolerance });
  if (hasWideWord(nodes, lineLengths) && positionsWithin(loosestTolerance).length === 0) {
    return bestFit(nodes, lineLengths);
  }
  for (let tolerance = 4; tolerance <= loosestTolerance; tolerance += 5) {
    const positions = positionsWithin(tolerance);
    if (positions.length > 0) {
      return positions;
    }
  }
  return bestFit(nodes, lineLengths);
}

export function breakLines(
  { syllables, ...text }: SyllabifiedText,
  lineLengths: ReadonlyArray<number>,
  hyphenationPenalty: number | undefined,
): ReadonlyArray<AttributedString.AttributedString> {
  const justified = text.runs[0]?.attributes.align === 'justify';
  const nodes = breakNodes(text, syllables, hyphenationPenalty || (justified ? 100 : 600));
  const lines: Array<AttributedString.AttributedString> = [];
  let start = 0;
  for (const position of breakPositions(nodes, lineLengths)) {
    const node = nodes[position];
    if (node === undefined || position === nodes.length - 1) {
      continue;
    }
    const line = AttributedString.slice(start, node.end, text);
    const isHyphenated = node.type === 'penalty' && node.width > 0;
    lines.push(isHyphenated ? AttributedString.append(hyphen, line) : line);
    start = node.end;
  }
  return [...lines, AttributedString.slice(start, text.string.length, text)];
}
