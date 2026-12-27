// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/textkit/src/engines/linebreaker/index.ts

import * as AttributedString from './attributedString.ts';
import { bestFit } from './bestFit.ts';
import type { BreakNode } from './breakNodes.ts';
import { knuthPlass } from './knuthPlass.ts';

export interface BreakableText extends AttributedString.AttributedString {
  readonly nodes: ReadonlyArray<BreakNode>;
  readonly indent: number;
}

export interface BrokenLine extends AttributedString.AttributedString {
  readonly start: Omit<AttributedString.LineStart, 'paragraph'>;
}

const hyphen = 0x2d;

function breakPositions(nodes: ReadonlyArray<BreakNode>, lineLengths: ReadonlyArray<number>) {
  const positionsWithin = (tolerance: number) => knuthPlass({ nodes, lineLengths, tolerance });
  for (let tolerance = 4; tolerance <= 54; tolerance += 5) {
    const positions = positionsWithin(tolerance);
    if (positions.length > 0) {
      return positions;
    }
    if (tolerance === 4 && positionsWithin(54).length === 0) {
      break;
    }
  }
  return bestFit(nodes, lineLengths);
}

export function widestSyllable({ nodes }: BreakableText) {
  return nodes.reduce(
    (widest, node) => (node.type === 'box' ? Math.max(widest, node.width) : widest),
    0,
  );
}

export function textFrom(
  paragraphs: ReadonlyArray<BreakableText>,
  { paragraph, node: firstNode, offset }: AttributedString.LineStart,
): ReadonlyArray<BreakableText> {
  const [first, ...others] = paragraphs.slice(paragraph);
  if (first === undefined || offset === 0) {
    return paragraphs.slice(paragraph);
  }
  const rest = {
    ...AttributedString.slice(offset, first.string.length, first),
    nodes: first.nodes.slice(firstNode).map((node) => ({ ...node, end: node.end - offset })),
    indent: 0,
  };
  return [rest, ...others];
}

export function breakLines(
  { string, runs, nodes }: BreakableText,
  lineLengths: ReadonlyArray<number>,
): ReadonlyArray<BrokenLine> {
  const text = { string, runs };
  const lines: Array<BrokenLine> = [];
  let start = { node: 0, offset: 0 };
  for (const position of breakPositions(nodes, lineLengths)) {
    const node = nodes[position];
    if (node === undefined || position === nodes.length - 1) {
      continue;
    }
    const line = { ...AttributedString.slice(start.offset, node.end, text), start };
    const isHyphenated = node.type === 'penalty' && node.width > 0;
    lines.push(isHyphenated ? AttributedString.append(hyphen, line) : line);
    start = { node: position + 1, offset: node.end };
  }
  return [...lines, { ...AttributedString.slice(start.offset, string.length, text), start }];
}
