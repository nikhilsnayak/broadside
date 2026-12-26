// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/node/shouldBreak.ts, packages/layout/src/node/splitNode.ts,
//   packages/layout/src/steps/resolvePagination.ts

import type { Flow, FlowView } from './flow.ts';
import { overruns, withoutBottomEdge, withoutTopEdge } from './pageCut.ts';
import { splitText } from './splitText.ts';

export interface Split {
  readonly current: ReadonlyArray<Flow>;
  readonly next: ReadonlyArray<Flow>;
  readonly oversized: ReadonlyArray<Flow>;
}

interface Room {
  readonly height: number;
  readonly fullPageHeight: number;
  readonly mustPlaceFirst: boolean;
}

function isFixed(node: Flow) {
  return node.placement._tag === 'Fixed';
}

function canWrap(node: Flow) {
  return node.placement._tag === 'Flowing' && node.placement.wrap;
}

function mustBreakBefore(node: Flow) {
  return node.placement._tag === 'Flowing' && node.placement.break;
}

function lacksPresence(child: Flow, rest: () => ReadonlyArray<Flow>, height: number) {
  const ahead = child.placement._tag === 'Flowing' ? child.placement.minPresenceAhead : 0;
  const end = child.box.top + child.box.height + child.box.marginBottom + ahead;
  if (!(end > height)) {
    return false;
  }
  const flowing = rest().filter((node) => !isFixed(node));
  const lowest = flowing.reduce(
    (bottom, { box }) => Math.max(bottom, box.top + box.height),
    Number.NEGATIVE_INFINITY,
  );
  return flowing.length === 0 || lowest > height;
}

function belongsOnNextPage(
  child: Flow,
  rest: () => ReadonlyArray<Flow>,
  { height, isFirst }: { readonly height: number; readonly isFirst: boolean },
) {
  if (mustBreakBefore(child)) {
    return true;
  }
  if (height < child.box.top + child.box.height) {
    return !canWrap(child);
  }
  return !isFirst && lacksPresence(child, rest, height);
}

function movedToNextPage(node: Flow): Flow {
  return node.placement._tag === 'Fixed'
    ? node
    : { ...node, placement: { ...node.placement, break: false, wrap: node._tag !== 'Image' } };
}

function childrenOf(node: Flow): ReadonlyArray<Flow> {
  return node._tag === 'View' ? node.children : [];
}

interface SplitNode {
  readonly current: Flow;
  readonly next: Flow;
  readonly oversized: ReadonlyArray<Flow>;
}

function splitView(node: FlowView, room: Room): SplitNode {
  const height = room.height - node.box.top;
  const nextHeight = node.box.height - height;
  const children = splitNodes(node.children, { ...room, height });
  const contentBottom = node.box.height - node.box.paddingBottom - node.box.borderBottomWidth;
  const outputFits =
    !hasNextPage(children) &&
    node.children.every(
      (child) =>
        isFixed(child) ||
        !overruns(child.box.top + child.box.height + child.box.marginBottom, height),
    );
  const isAskedAgain = node.dynamic !== undefined && outputFits && height < contentBottom;
  const current = withoutBottomEdge(node);
  const next = withoutTopEdge(node);
  return {
    current: {
      ...current,
      style: { ...current.style, height },
      children: children.current,
      dynamic: outputFits ? node.dynamic : undefined,
    },
    next: {
      ...next,
      dynamic: isAskedAgain ? node.dynamic : undefined,
      style:
        node.style.height !== undefined && nextHeight
          ? { ...next.style, height: nextHeight }
          : next.style,
      children: isAskedAgain ? node.children : children.next,
    },
    oversized: children.oversized,
  };
}

function splitNode(node: Flow, room: Room): SplitNode | undefined {
  if (!canWrap(node)) {
    return undefined;
  }
  switch (node._tag) {
    case 'View':
      return splitView(node, room);
    case 'Text':
      return { ...splitText(node, room.height, room.mustPlaceFirst), oversized: [] };
    case 'Image':
      return undefined;
  }
}

export function splitNodes(nodes: ReadonlyArray<Flow>, room: Room): Split {
  const current: Array<Flow> = [];
  const next: Array<Flow> = [];
  const oversized: Array<Flow> = [];
  for (const [index, child] of nodes.entries()) {
    if (isFixed(child)) {
      current.push(child);
      next.push(child);
      continue;
    }
    const rest = () => nodes.slice(index + 1);
    const restFixed = () => rest().filter(isFixed);
    const isFirst = current.every(isFixed);
    const mustPlace = room.mustPlaceFirst && isFirst;
    const isBelowPage = room.height <= child.box.top;
    if (isBelowPage && !mustPlace) {
      next.push(child);
      continue;
    }
    if (isBelowPage || (!(child.box.height <= room.fullPageHeight) && !canWrap(child))) {
      return {
        current: [...current, child],
        next: [...next, ...rest()],
        oversized: [...oversized, child],
      };
    }
    if (!mustPlace && belongsOnNextPage(child, rest, { height: room.height, isFirst })) {
      return {
        current: [...current, ...restFixed()],
        next: [...next, movedToNextPage(child), ...rest()],
        oversized,
      };
    }
    if (!overruns(child.box.top + child.box.height, room.height)) {
      current.push(child);
      continue;
    }
    const split = splitNode(child, { ...room, mustPlaceFirst: mustPlace });
    const keepsNothing =
      split !== undefined && childrenOf(child).length > 0 && childrenOf(split.current).length === 0;
    if (keepsNothing && !isFirst) {
      return {
        current: [...current, ...restFixed()],
        next: [...next, child, ...rest()],
        oversized,
      };
    }
    if (split === undefined || keepsNothing) {
      return {
        current: [...current, child, ...restFixed()],
        next: [...next, ...rest()],
        oversized,
      };
    }
    current.push(split.current);
    next.push(split.next);
    oversized.push(...split.oversized);
  }
  return { current, next, oversized };
}

export function placeFirstWhole(nodes: ReadonlyArray<Flow>): Split {
  const first = nodes.findIndex((node) => !isFixed(node));
  return {
    current: nodes.filter((node, index) => index <= first || isFixed(node)),
    next: nodes.filter((node, index) => index > first || isFixed(node)),
    oversized: nodes.slice(first, first + 1),
  };
}

export function hasNextPage({ next }: Split) {
  return !next.every(isFixed);
}

export function remainingWork(nodes: ReadonlyArray<Flow>): number {
  return nodes.reduce((total, node) => {
    if (node.placement._tag === 'Fixed') {
      return total;
    }
    const pendingProps = Number(node.placement.break) + Number(!node.placement.wrap);
    return total + 1 + workInside(node) + pendingProps;
  }, 0);
}

function workInside(node: Flow) {
  switch (node._tag) {
    case 'View':
      return remainingWork(node.children);
    case 'Text':
      return node.text.lines.length;
    case 'Image':
      return 0;
  }
}
