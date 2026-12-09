// Ported from react-pdf's line breaker (packages/textkit/src/engines/linebreaker: index,
// knuthPlass, bestFit, linkedList), MIT License, Copyright (c) 2017-present Diego Muracciole.

import * as AttributedString from './string.ts';

type Node =
  | {
      readonly type: 'penalty';
      readonly width: number;
      readonly penalty: number;
      readonly flagged: number;
    }
  | { readonly type: 'box'; readonly width: number; readonly start: number; readonly end: number }
  | {
      readonly type: 'glue';
      readonly width: number;
      readonly start: number;
      readonly end: number;
      readonly stretch: number;
      readonly shrink: number;
    };

interface Sum {
  readonly width: number;
  readonly stretch: number;
  readonly shrink: number;
}

interface Breakpoint {
  readonly position: number;
  readonly demerits: number;
  readonly line: number;
  readonly fitnessClass: number;
  readonly totals: Sum;
  readonly previous: Active | null;
}

interface Active {
  readonly data: Breakpoint;
  prev: Active | null;
  next: Active | null;
}

const infinity = 10000;

class ActiveList {
  head: Active | null = null;
  tail: Active | null = null;
  size = 0;

  private linked(node: Active) {
    return !(
      (node.prev === null && node.next === null && this.tail !== node && this.head !== node) ||
      this.size === 0
    );
  }

  insertBefore(node: Active, added: Active) {
    if (!this.linked(node)) {
      return;
    }
    added.prev = node.prev;
    added.next = node;
    if (node.prev === null) {
      this.head = added;
    } else {
      node.prev.next = added;
    }
    node.prev = added;
    this.size += 1;
  }

  push(added: Active) {
    if (this.tail === null) {
      this.head = added;
      this.tail = added;
      added.prev = null;
      added.next = null;
      this.size += 1;
      return;
    }
    const node = this.tail;
    if (!this.linked(node)) {
      return;
    }
    added.prev = node;
    added.next = node.next;
    if (node.next === null) {
      this.tail = added;
    } else {
      node.next.prev = added;
    }
    node.next = added;
    this.size += 1;
  }

  remove(node: Active) {
    if (!this.linked(node)) {
      return;
    }
    if (node.prev === null) {
      this.head = node.next;
    } else {
      node.prev.next = node.next;
    }
    if (node.next === null) {
      this.tail = node.prev;
    } else {
      node.next.prev = node.prev;
    }
    this.size -= 1;
  }
}

const active = (data: Breakpoint): Active => ({ data, prev: null, next: null });

const cost = (
  nodes: ReadonlyArray<Node>,
  lineLengths: ReadonlyArray<number>,
  sum: Sum,
  end: number,
  from: Breakpoint,
  currentLine: number,
) => {
  const node = nodes[end];
  const width = sum.width - from.totals.width + (node?.type === 'penalty' ? node.width : 0);
  const lineLength =
    (currentLine < lineLengths.length ? lineLengths[currentLine - 1] : lineLengths.at(-1)) ?? 0;
  if (width < lineLength) {
    const stretch = sum.stretch - from.totals.stretch;
    return stretch > 0 ? (lineLength - width) / stretch : infinity;
  }
  if (width > lineLength) {
    const shrink = sum.shrink - from.totals.shrink;
    return shrink > 0 ? (lineLength - width) / shrink : infinity;
  }
  return 0;
};

const sumFrom = (nodes: ReadonlyArray<Node>, sum: Sum, index: number): Sum => {
  let { width, stretch, shrink } = sum;
  for (let at = index; at < nodes.length; at += 1) {
    const node = nodes[at];
    if (node?.type === 'glue') {
      width += node.width;
      stretch += node.stretch;
      shrink += node.shrink;
    } else if (
      node?.type === 'box' ||
      (node?.type === 'penalty' && node.penalty === -infinity && at > index)
    ) {
      break;
    }
  }
  return { width, stretch, shrink };
};

const knuthPlass = (
  nodes: ReadonlyArray<Node>,
  lineLengths: ReadonlyArray<number>,
  tolerance: number,
): ReadonlyArray<number> => {
  const actives = new ActiveList();
  let sum: Sum = { width: 0, stretch: 0, shrink: 0 };
  actives.push(
    active({
      position: 0,
      demerits: 0,
      line: 0,
      fitnessClass: 0,
      totals: { width: 0, stretch: 0, shrink: 0 },
      previous: null,
    }),
  );
  const candidates = Array.from({ length: 4 }, () => ({
    active: undefined as Active | undefined,
    demerits: Infinity,
  }));

  const mainLoop = (node: Node, index: number) => {
    let current = actives.head;
    while (current !== null) {
      let currentLine = 0;
      for (const candidate of candidates) {
        candidate.active = undefined;
        candidate.demerits = Infinity;
      }
      while (current !== null) {
        currentLine = current.data.line + 1;
        const ratio = cost(nodes, lineLengths, sum, index, current.data, currentLine);
        const forced = node.type === 'penalty' && node.penalty === -infinity;
        if (ratio < -1 || forced) {
          actives.remove(current);
        }
        if (ratio >= -1 && ratio <= tolerance) {
          const badness = 100 * Math.abs(ratio) ** 3;
          const lineDemerits = 10 + badness;
          let demerits = lineDemerits * lineDemerits;
          if (node.type === 'penalty' && node.penalty >= 0) {
            demerits += node.penalty * node.penalty;
          } else if (node.type === 'penalty' && node.penalty !== -infinity) {
            demerits -= node.penalty * node.penalty;
          }
          const previous = nodes[current.data.position];
          if (node.type === 'penalty' && previous?.type === 'penalty') {
            demerits += 100 * node.flagged * previous.flagged;
          }
          const currentClass = ratio < -0.5 ? 0 : ratio <= 0.5 ? 1 : ratio <= 1 ? 2 : 3;
          if (Math.abs(currentClass - current.data.fitnessClass) > 1) {
            demerits += 3000;
          }
          demerits += current.data.demerits;
          const candidate = candidates[currentClass];
          if (candidate !== undefined && demerits < candidate.demerits) {
            candidate.active = current;
            candidate.demerits = demerits;
          }
        }
        current = current.next;
        if (
          current !== null &&
          current.data.line >= currentLine &&
          currentLine < lineLengths.length
        ) {
          break;
        }
      }
      const totals = sumFrom(nodes, sum, index);
      for (const [fitnessClass, candidate] of candidates.entries()) {
        if (candidate.demerits === Infinity || candidate.active === undefined) {
          continue;
        }
        const added = active({
          position: index,
          demerits: candidate.demerits,
          line: candidate.active.data.line + 1,
          fitnessClass,
          totals,
          previous: candidate.active,
        });
        if (current !== null) {
          actives.insertBefore(current, added);
        } else {
          actives.push(added);
        }
      }
    }
  };

  for (const [index, node] of nodes.entries()) {
    if (node.type === 'box') {
      sum = { ...sum, width: sum.width + node.width };
    } else if (node.type === 'glue') {
      if (index > 0 && nodes[index - 1]?.type === 'box') {
        mainLoop(node, index);
      }
      sum = {
        width: sum.width + node.width,
        stretch: sum.stretch + node.stretch,
        shrink: sum.shrink + node.shrink,
      };
    } else if (node.penalty !== infinity) {
      mainLoop(node, index);
    }
  }

  if (actives.size === 0) {
    return [];
  }
  let best: Active | null = null;
  for (let node = actives.head; node !== null; node = node.next) {
    if (node.data.demerits < (best?.data.demerits ?? Infinity)) {
      best = node;
    }
  }
  const breaks: Array<number> = [];
  for (let node = best; node !== null; node = node.data.previous) {
    breaks.push(node.data.position);
  }
  return breaks.toReversed();
};

const skipPastGlueAndPenalty = (nodes: ReadonlyArray<Node>, start: number) => {
  let at = start + 1;
  while (at < nodes.length && (nodes[at]?.type === 'glue' || nodes[at]?.type === 'penalty')) {
    at += 1;
  }
  return nodes[at - 1];
};

const nextBreakpoint = (
  nodes: ReadonlyArray<Node>,
  widths: ReadonlyArray<number>,
  lineNumber: number,
) => {
  let position: number | null = null;
  let minimumBadness = Infinity;
  let width = 0;
  let stretch = 0;
  let shrink = 0;
  const lineLength = widths[Math.min(lineNumber, widths.length - 1)] ?? 0;
  const ratio = (node: Node) => {
    if (width < lineLength) {
      const nodeStretch = node.type === 'glue' ? node.stretch : null;
      if (!nodeStretch) {
        return infinity;
      }
      return stretch - nodeStretch > 0 ? (lineLength - width) / stretch : infinity;
    }
    if (width > lineLength) {
      const nodeShrink = node.type === 'glue' ? node.shrink : null;
      if (!nodeShrink) {
        return infinity;
      }
      return shrink - nodeShrink > 0 ? (lineLength - width) / shrink : infinity;
    }
    return 0;
  };
  let hyphenWidth = 0;
  for (const [index, node] of nodes.entries()) {
    if (node.type === 'box') {
      width += node.width;
    }
    if (node.type === 'glue') {
      width += node.width;
      stretch += node.stretch;
      shrink += node.shrink;
    }
    const end = skipPastGlueAndPenalty(nodes, index);
    hyphenWidth = end?.type === 'penalty' ? end.width : 0;
    if (width - shrink + hyphenWidth > lineLength) {
      if (position === null) {
        let at = index === 0 ? index + 1 : index;
        while (at < nodes.length && (nodes[at]?.type === 'glue' || nodes[at]?.type === 'penalty')) {
          at += 1;
        }
        position = at - 1;
      }
      break;
    }
    if (node.type === 'penalty' || node.type === 'glue') {
      const badness =
        100 * Math.abs(ratio(node)) ** 3 + (node.type === 'penalty' ? node.penalty : 0);
      if (minimumBadness >= badness) {
        position = index;
        minimumBadness = badness;
      }
    }
  }
  return width - shrink + hyphenWidth > lineLength ? position : null;
};

const bestFit = (nodes: ReadonlyArray<Node>, widths: ReadonlyArray<number>) => {
  let count = 0;
  let lineNumber = 0;
  let rest = nodes;
  const breaks = [0];
  while (rest.length > 0) {
    const breakpoint = nextBreakpoint(rest, widths, lineNumber);
    if (breakpoint === null) {
      break;
    }
    count += breakpoint;
    breaks.push(count);
    rest = rest.slice(breakpoint + 1);
    count += 1;
    lineNumber += 1;
  }
  return breaks;
};

const nodesOf = (
  target: AttributedString.AttributedString,
  hyphenationPenalty: number | undefined,
): ReadonlyArray<Node> => {
  const align = target.runs[0]?.attributes.align;
  const penalty = hyphenationPenalty || (align === 'justify' ? 100 : 600);
  const syllables = target.syllables ?? [];
  const nodes: Array<Node> = [];
  let start = 0;
  for (const [index, { string, hyphen }] of syllables.entries()) {
    const end = start + string.length;
    const width = AttributedString.advanceWidthBetween(start, end, target);
    if (string.trim() === '') {
      nodes.push({
        type: 'glue',
        width,
        start,
        end,
        stretch: (width * 3) / 6,
        shrink: (width * 3) / 9,
      });
    } else {
      const next = syllables[index + 1];
      const withinWord = next?.string !== ' ';
      nodes.push({ type: 'box', width, start, end });
      if (next !== undefined && withinWord) {
        nodes.push(
          hyphen
            ? { type: 'penalty', width: 5, penalty, flagged: 1 }
            : { type: 'penalty', width: 0, penalty: 0, flagged: 0 },
        );
      }
    }
    start = end;
  }
  nodes.push(
    { type: 'glue', width: 0, start, end: start, stretch: infinity, shrink: 0 },
    { type: 'penalty', width: 0, penalty: -infinity, flagged: 1 },
  );
  return nodes;
};

const breakLines = (
  target: AttributedString.AttributedString,
  nodes: ReadonlyArray<Node>,
  breaks: ReadonlyArray<number>,
) => {
  let start = 0;
  const lines: Array<AttributedString.AttributedString> = [];
  for (const breakpoint of breaks) {
    const node = nodes[breakpoint];
    const previous = nodes[breakpoint - 1];
    if (breakpoint === nodes.length - 1 || node === undefined) {
      continue;
    }
    let end: number;
    let line: AttributedString.AttributedString;
    if (node.type === 'penalty') {
      end = previous !== undefined && previous.type !== 'penalty' ? previous.end : Number.NaN;
      line = AttributedString.slice(start, end, target);
      if (node.width > 0) {
        line = AttributedString.insertGlyph(line.string.length, 0x2d, line);
      }
    } else {
      end = node.end;
      line = AttributedString.slice(start, end, target);
    }
    start = end;
    lines.push(line);
  }
  lines.push(AttributedString.slice(start, target.string.length, target));
  return lines;
};

export const linebreak = (
  target: AttributedString.AttributedString,
  widths: ReadonlyArray<number>,
  hyphenationPenalty: number | undefined,
): ReadonlyArray<AttributedString.AttributedString> => {
  let tolerance = 4;
  const nodes = nodesOf(target, hyphenationPenalty);
  let breaks = knuthPlass(nodes, widths, tolerance);
  while (breaks.length === 0 && tolerance < 50) {
    tolerance += 5;
    breaks = knuthPlass(nodes, widths, tolerance);
  }
  if (breaks.length === 0 || (breaks.length === 1 && breaks[0] === 0)) {
    breaks = bestFit(nodes, widths);
  }
  return breakLines(target, nodes, breaks.slice(1));
};
