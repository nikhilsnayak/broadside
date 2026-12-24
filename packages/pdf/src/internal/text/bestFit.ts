// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/textkit/src/engines/linebreaker/bestFit.ts

import { type BreakNode, type Extent, addNode, infinity, lengthOfLine } from './breakNodes.ts';

const rigid = { stretch: 0, shrink: 0 };

function adjustmentRatio(node: BreakNode, line: Extent, lineLength: number) {
  const own = node.type === 'glue' ? node : rigid;
  if (line.width < lineLength) {
    return own.stretch !== 0 && line.stretch > own.stretch
      ? (lineLength - line.width) / line.stretch
      : infinity;
  }
  if (line.width > lineLength) {
    return own.shrink !== 0 && line.shrink > own.shrink
      ? (lineLength - line.width) / line.shrink
      : infinity;
  }
  return 0;
}

function lastBeforeNextBox(nodes: ReadonlyArray<BreakNode>, position: number) {
  let last = position;
  while (last + 1 < nodes.length && nodes[last + 1]?.type !== 'box') {
    last += 1;
  }
  return last;
}

function hyphenWidthAt(node: BreakNode | undefined) {
  return node?.type === 'penalty' ? node.width : 0;
}

function nextBreak(nodes: ReadonlyArray<BreakNode>, start: number, lineLength: number) {
  let best: number | undefined;
  let lowestBadness = Infinity;
  let line: Extent = { width: 0, stretch: 0, shrink: 0 };
  for (let position = start; position < nodes.length; position += 1) {
    const node = nodes[position];
    if (node === undefined) {
      break;
    }
    line = addNode(line, node);
    const hyphenWidth = hyphenWidthAt(nodes[lastBeforeNextBox(nodes, position)]);
    if (line.width - line.shrink + hyphenWidth > lineLength) {
      return best ?? lastBeforeNextBox(nodes, Math.max(position - 1, start));
    }
    if (node.type !== 'box') {
      const penalty = node.type === 'penalty' ? node.penalty : 0;
      const badness = 100 * Math.abs(adjustmentRatio(node, line, lineLength)) ** 3 + penalty;
      if (badness <= lowestBadness) {
        best = position;
        lowestBadness = badness;
      }
    }
  }
  return undefined;
}

export function bestFit(
  nodes: ReadonlyArray<BreakNode>,
  lineLengths: ReadonlyArray<number>,
): ReadonlyArray<number> {
  const positions: Array<number> = [];
  let start = 0;
  while (start < nodes.length) {
    const position = nextBreak(nodes, start, lengthOfLine(positions.length, lineLengths));
    if (position === undefined) {
      break;
    }
    positions.push(position);
    start = position + 1;
  }
  return positions;
}
