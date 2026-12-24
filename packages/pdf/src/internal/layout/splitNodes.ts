// Ported from react-pdf's layout (packages/layout/src: steps/resolvePagination, node/shouldBreak,
// node/splitNode, node/getWrap, text/splitText, text/lineIndexAtHeight, page/getWrapArea and
// page/getContentArea), MIT License, Copyright (c) 2017-present Diego Muracciole.

import type { Flow, FlowText, FlowView } from './flow.ts';
import type { Typeset } from './textParagraph.ts';

export type Item = Flow<Typeset>;

const safetyThreshold = 0.001;

function isFixed(node: Item) {
  return node.placement._tag === 'Fixed';
}

function allFixed(nodes: ReadonlyArray<Item>) {
  return nodes.every(isFixed);
}

function canWrap(node: Item) {
  return node.placement._tag === 'Flowing' && node.placement.wrap;
}

function tagOf(node: Item) {
  return node._tag.toLowerCase();
}

function moved(node: Item): Item {
  return node.placement._tag === 'Fixed'
    ? node
    : {
        ...node,
        placement: { ...node.placement, break: false, wrap: node._tag !== 'Image' },
      };
}

function furthestEnd(nodes: ReadonlyArray<Item>) {
  return nodes.length === 0 ? undefined : Math.max(...nodes.map(({ box }) => box.top + box.height));
}

function endOfPresence(child: Item, future: ReadonlyArray<Item>) {
  const ahead = child.placement._tag === 'Flowing' ? child.placement.minPresenceAhead : 0;
  const end = child.box.top + child.box.height + child.box.marginBottom + ahead;
  const furthest = furthestEnd(future.filter((node) => !isFixed(node)));
  return furthest === undefined ? end : Math.min(end, furthest);
}

function shouldBreak(
  child: Item,
  future: ReadonlyArray<Item>,
  height: number,
  previous: ReadonlyArray<Item>,
) {
  if (child.placement._tag === 'Fixed') {
    return false;
  }
  const shouldSplit = height < child.box.top + child.box.height;
  const improves = previous.some((node) => !isFixed(node));
  return (
    child.placement.break ||
    (shouldSplit && !canWrap(child)) ||
    (!shouldSplit && endOfPresence(child, future) > height && improves)
  );
}

function lineTop(lines: Typeset['lines'], index: number) {
  const first = lines[0];
  const last = lines.at(-1);
  if (first === undefined || last === undefined || index <= 0) {
    return 0;
  }
  const line = lines[index];
  return line === undefined ? last.box.y - first.box.y + last.box.height : line.box.y - first.box.y;
}

function lineIndexAtHeight(lines: Typeset['lines'], height: number) {
  for (let i = 0; i < lines.length; i++) {
    const bottom = lineTop(lines, i) + (lines[i]?.box.height ?? 0);
    if (bottom > height + safetyThreshold) {
      return i;
    }
  }
  return lines.length;
}

function lineBreak(node: FlowText<Typeset>, height: number, force: boolean) {
  const { orphans, widows } = node.lineBreaks;
  const count = node.text.lines.length;
  const sliced = lineIndexAtHeight(node.text.lines, height - node.box.top);
  if (force) {
    return Math.min(Math.max(sliced, 1), count);
  }
  if (sliced === 0) {
    return 0;
  }
  if (count < orphans) {
    return count;
  }
  if (sliced < orphans || count < orphans + widows) {
    return 0;
  }
  if (count === orphans + widows) {
    return orphans;
  }
  if (count - sliced < widows) {
    return count - widows;
  }
  return sliced;
}

function bottomless<N extends Item>(node: N): N {
  return {
    ...node,
    style: {
      ...node.style,
      marginBottom: 0,
      paddingBottom: 0,
      borderBottomWidth: 0,
      borderBottomLeftRadius: 0,
      borderBottomRightRadius: 0,
    },
    corners: { ...node.corners, bottomLeft: 0, bottomRight: 0 },
  };
}

function topless<N extends Item>(node: N): N {
  return {
    ...node,
    style: {
      ...node.style,
      marginTop: 0,
      paddingTop: 0,
      borderTopWidth: 0,
      borderTopLeftRadius: 0,
      borderTopRightRadius: 0,
    },
    corners: { ...node.corners, topLeft: 0, topRight: 0 },
  };
}

function splitText(node: FlowText<Typeset>, height: number, force: boolean) {
  const index = lineBreak(node, height, force);
  const { lines } = node.text;
  const current: FlowText<Typeset> = {
    ...bottomless(node),
    text: { ...node.text, lines: lines.slice(0, index) },
    split: true,
    exclusions: [],
  };
  const next: FlowText<Typeset> = {
    ...topless(node),
    text: { ...node.text, lines: lines.slice(index) },
    split: true,
    exclusions: [],
  };
  return [current, next] as const;
}

function splitView(
  node: FlowView<Typeset>,
  height: number,
  contentArea: number,
  force: boolean,
  warnings: Array<string>,
): readonly [FlowView<Typeset>, FlowView<Typeset>] {
  const top = node.box.top;
  const nextHeight = node.box.height - (height - top);
  const [current, next] = splitNodes(height - top, contentArea, node.children, force, warnings);
  const bottom = bottomless(node);
  const rest = topless(node);
  return [
    { ...bottom, style: { ...bottom.style, height: height - top }, children: current },
    {
      ...rest,
      style:
        node.style.height !== undefined && nextHeight
          ? { ...rest.style, height: nextHeight }
          : rest.style,
      children: next,
    },
  ];
}

export function childrenOf(node: Item): ReadonlyArray<Item> {
  return node._tag === 'View' ? node.children : [];
}

function splitNodes(
  height: number,
  contentArea: number,
  nodes: ReadonlyArray<Item>,
  force: boolean,
  warnings: Array<string>,
): readonly [ReadonlyArray<Item>, ReadonlyArray<Item>] {
  const current: Array<Item> = [];
  const next: Array<Item> = [];
  for (const [i, child] of nodes.entries()) {
    const future = nodes.slice(i + 1);
    const futureFixed = future.filter(isFixed);
    const { top, height: nodeHeight } = child.box;
    if (isFixed(child)) {
      next.push(child);
      current.push(child);
      continue;
    }
    const forced = force && current.every(isFixed);
    if (height <= top) {
      if (forced) {
        current.push(child);
        next.push(...future);
        warnings.push(tagOf(child));
        break;
      }
      next.push(child);
      continue;
    }
    if (!(nodeHeight <= contentArea) && !canWrap(child)) {
      current.push(child);
      next.push(...future);
      warnings.push(tagOf(child));
      break;
    }
    if (!forced && shouldBreak(child, future, height, current)) {
      current.push(...futureFixed);
      next.push(moved(child), ...future);
      break;
    }
    if (height + safetyThreshold < top + nodeHeight) {
      if (!canWrap(child) || child._tag === 'Image') {
        current.push(child, ...futureFixed);
        next.push(...future);
        break;
      }
      const [currentChild, nextChild] =
        child._tag === 'Text'
          ? splitText(child, height, forced)
          : splitView(child, height, contentArea, forced, warnings);
      if (childrenOf(child).length > 0 && childrenOf(currentChild).length === 0) {
        if (allFixed(current) || forced) {
          current.push(child, ...futureFixed);
          next.push(...future);
        } else {
          current.push(...futureFixed);
          next.push(child, ...future);
        }
        break;
      }
      current.push(currentChild);
      next.push(nextChild);
      continue;
    }
    current.push(child);
  }
  return [current, next];
}

export function sizeOf(nodes: ReadonlyArray<Item>): number {
  return nodes.reduce((total, node) => {
    if (node.placement._tag === 'Fixed') {
      return total;
    }
    const held =
      node._tag === 'View'
        ? sizeOf(node.children)
        : node._tag === 'Text'
          ? node.text.lines.length
          : 0;
    return total + 1 + held + Number(node.placement.break) + Number(!node.placement.wrap);
  }, 0);
}

export interface Split {
  readonly current: ReadonlyArray<Item>;
  readonly next: ReadonlyArray<Item>;
  readonly warnings: ReadonlyArray<string>;
}

export function attempt(
  height: number,
  contentArea: number,
  nodes: ReadonlyArray<Item>,
  force: boolean,
): Split {
  const warnings: Array<string> = [];
  const [current, next] = splitNodes(height, contentArea, nodes, force, warnings);
  return { current, next, warnings };
}

export function whole(nodes: ReadonlyArray<Item>): Split {
  const index = nodes.findIndex((node) => !isFixed(node));
  const child = nodes[index];
  return child === undefined
    ? { current: nodes, next: [], warnings: [] }
    : {
        current: nodes.filter((node, i) => i <= index || isFixed(node)),
        next: nodes.filter((node, i) => i > index || isFixed(node)),
        warnings: [tagOf(child)],
      };
}

export function finished({ next }: Split) {
  return next.length === 0 || allFixed(next);
}
