// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/textkit/src/engines/linebreaker/knuthPlass.ts

import { type BreakNode, type Extent, addNode, infinity, lengthOfLine } from './breakNodes.ts';

interface Breakpoint {
  readonly position: number;
  readonly line: number;
  readonly flagged: boolean;
  readonly demerits: number;
  readonly fitnessClass: number;
  readonly nextLineStart: Extent;
  readonly previous: Breakpoint | undefined;
}

interface Paragraph {
  readonly nodes: ReadonlyArray<BreakNode>;
  readonly lineLengths: ReadonlyArray<number>;
  readonly tolerance: number;
}

interface BreakPlace {
  readonly position: number;
  readonly node: BreakNode;
  readonly before: Extent;
  readonly nextLineStart: Extent;
}

function isForced(node: BreakNode) {
  return node.type === 'penalty' && node.penalty === -infinity;
}

function canBreakAt(node: BreakNode, previous: BreakNode | undefined) {
  switch (node.type) {
    case 'box':
      return false;
    case 'glue':
      return previous?.type === 'box';
    case 'penalty':
      return node.penalty !== infinity;
  }
}

function adjustmentRatio({ node, before }: BreakPlace, from: Breakpoint, lineLength: number) {
  const start = from.nextLineStart;
  const width = before.width - start.width + (node.type === 'penalty' ? node.width : 0);
  if (width < lineLength) {
    const stretch = before.stretch - start.stretch;
    return stretch > 0 ? (lineLength - width) / stretch : infinity;
  }
  if (width > lineLength) {
    const shrink = before.shrink - start.shrink;
    return shrink > 0 ? (lineLength - width) / shrink : infinity;
  }
  return 0;
}

function fitnessClassOf(ratio: number) {
  if (ratio < -0.5) {
    return 0;
  }
  if (ratio <= 0.5) {
    return 1;
  }
  return ratio <= 1 ? 2 : 3;
}

function lineDemerits(node: BreakNode, ratio: number) {
  const badness = 100 * Math.abs(ratio) ** 3;
  const demerits = (10 + badness) * (10 + badness);
  if (node.type !== 'penalty' || isForced(node)) {
    return demerits;
  }
  const squaredPenalty = node.penalty * node.penalty;
  return node.penalty >= 0 ? demerits + squaredPenalty : demerits - squaredPenalty;
}

function breakAfter(from: Breakpoint, place: BreakPlace, ratio: number): Breakpoint {
  const flagged = place.node.type === 'penalty' && place.node.flagged;
  const fitnessClass = fitnessClassOf(ratio);
  let demerits = lineDemerits(place.node, ratio);
  if (flagged && from.flagged) {
    demerits += 100;
  }
  if (Math.abs(fitnessClass - from.fitnessClass) > 1) {
    demerits += 3000;
  }
  return {
    position: place.position,
    line: from.line + 1,
    flagged,
    demerits: demerits + from.demerits,
    fitnessClass,
    nextLineStart: place.nextLineStart,
    previous: from,
  };
}

function skipGlue(nodes: ReadonlyArray<BreakNode>, position: number, before: Extent): Extent {
  let extent = before;
  for (let index = position; index < nodes.length; index += 1) {
    const node = nodes[index];
    if (node === undefined || node.type === 'box') {
      break;
    }
    extent = addNode(extent, node);
  }
  return extent;
}

function groupByLineLength(
  breakpoints: ReadonlyArray<Breakpoint>,
  lineLengths: ReadonlyArray<number>,
): ReadonlyArray<ReadonlyArray<Breakpoint>> {
  const groups: Array<Array<Breakpoint>> = [];
  for (const breakpoint of breakpoints) {
    const group = groups.at(-1);
    const previous = group?.at(-1);
    if (
      group === undefined ||
      previous === undefined ||
      (breakpoint.line > previous.line && previous.line + 1 < lineLengths.length)
    ) {
      groups.push([breakpoint]);
    } else {
      group.push(breakpoint);
    }
  }
  return groups;
}

function breakAt(
  place: BreakPlace,
  active: ReadonlyArray<Breakpoint>,
  { lineLengths, tolerance }: Paragraph,
): ReadonlyArray<Breakpoint> {
  const next: Array<Breakpoint> = [];
  for (const group of groupByLineLength(active, lineLengths)) {
    const bestByFitness: Array<Breakpoint | undefined> = [];
    for (const from of group) {
      const ratio = adjustmentRatio(place, from, lengthOfLine(from.line, lineLengths));
      if (!(ratio < -1 || isForced(place.node))) {
        next.push(from);
      }
      if (ratio >= -1 && ratio <= tolerance) {
        const candidate = breakAfter(from, place, ratio);
        const best = bestByFitness[candidate.fitnessClass];
        if (candidate.demerits < (best?.demerits ?? Infinity)) {
          bestByFitness[candidate.fitnessClass] = candidate;
        }
      }
    }
    next.push(...bestByFitness.filter((breakpoint) => breakpoint !== undefined));
  }
  return next;
}

export function knuthPlass(paragraph: Paragraph): ReadonlyArray<number> {
  const { nodes } = paragraph;
  let before: Extent = { width: 0, stretch: 0, shrink: 0 };
  let active: ReadonlyArray<Breakpoint> = [
    {
      position: 0,
      line: 0,
      flagged: false,
      demerits: 0,
      fitnessClass: 0,
      nextLineStart: before,
      previous: undefined,
    },
  ];
  for (const [position, node] of nodes.entries()) {
    if (canBreakAt(node, nodes[position - 1])) {
      const nextLineStart = skipGlue(nodes, position, before);
      active = breakAt({ position, node, before, nextLineStart }, active, paragraph);
    }
    before = addNode(before, node);
  }

  let best: Breakpoint | undefined;
  for (const breakpoint of active) {
    if (breakpoint.demerits < (best?.demerits ?? Infinity)) {
      best = breakpoint;
    }
  }
  const positions: Array<number> = [];
  while (best?.previous !== undefined) {
    positions.push(best.position);
    best = best.previous;
  }
  return positions.toReversed();
}
