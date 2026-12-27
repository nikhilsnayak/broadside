// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/node/shouldBreak.ts, packages/layout/src/node/splitNode.ts,
//   packages/layout/src/steps/resolvePagination.ts

import { isSet } from '../style/resolvedStyle.ts';
import { numberOrZero } from '../style/units.ts';
import {
  anchorChildren,
  isPlaced,
  isStretched,
  keepAnchored,
  type Parent,
  raiseAnchored,
  withBasisKept,
  withRowGapResolved,
} from './anchor.ts';
import { contentArea } from './box.ts';
import { hasClearance } from './floats.ts';
import { type Flow, type FlowView, isFloating, isInFlow, isRowStyle, isWrapping } from './flow.ts';
import { linesOf, withPlacesKept, withTopsKept } from './keepPlaces.ts';
import { aboveCut, belowCut, hasOwnHeight, heightsRepeatedAfter, overruns } from './pageCut.ts';
import { splitText } from './splitText.ts';

export interface Split {
  readonly current: ReadonlyArray<Flow>;
  readonly next: ReadonlyArray<Flow>;
  readonly oversized: ReadonlyArray<Flow>;
  readonly placed: boolean;
}

type FirstContent = 'mayMove' | 'splitsApart' | 'mustStay';

interface Room {
  readonly parent: Parent;
  readonly height: number;
  readonly fullPageHeight: number;
  readonly first: FirstContent;
  readonly anchor: 'page' | 'view';
  readonly remainder: 'drop' | 'keep';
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
  if (ahead === 0 || !(end > height)) {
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
  { height, first, isFirst }: Pick<Room, 'height' | 'first'> & { readonly isFirst: boolean },
) {
  if (first === 'mayMove' && mustBreakBefore(child)) {
    return true;
  }
  if (height < child.box.top + child.box.height) {
    return !canWrap(child);
  }
  return !isFirst && lacksPresence(child, rest, height);
}

function withoutBreak(node: Flow): Flow {
  if (node.placement._tag === 'Fixed') {
    return node;
  }
  const placement = { ...node.placement, break: false };
  if (node._tag !== 'View') {
    return { ...node, placement };
  }
  const first = node.children.findIndex((child) => isInFlow(child) && !isFixed(child));
  const children = node.children.map((child, index) =>
    index === first ? withoutBreak(child) : child,
  );
  return { ...node, placement, children };
}

function movedToNextPage(node: Flow): Flow {
  const moved = withoutBreak(node);
  return moved.placement._tag === 'Fixed'
    ? moved
    : { ...moved, placement: { ...moved.placement, wrap: node._tag !== 'Image' } };
}

interface SplitNode {
  readonly current: Flow;
  readonly next: Flow | undefined;
  readonly oversized: ReadonlyArray<Flow>;
  readonly placed: boolean;
}

function spaceAboveLines(node: Flow) {
  const [line] = node._tag === 'Text' ? node.text.lines : [];
  return line === undefined || node._tag !== 'Text' ? 0 : line.box.y - node.text.top;
}

function startOfRest(next: ReadonlyArray<Flow>, height: number) {
  const starts = next
    .filter((node) => isInFlow(node) && !isFixed(node))
    .map((node) => node.box.top - node.box.marginTop + spaceAboveLines(node));
  return Math.max(0, Math.min(height, ...starts));
}

function heightRepeatedBefore({ style, children }: FlowView, cut: number) {
  if (isRowStyle(style) || isWrapping(style)) {
    return 0;
  }
  const gap = numberOrZero(style.rowGap);
  const height = children
    .filter((child) => isFixed(child) && isInFlow(child) && child.box.top < cut)
    .reduce((sum, { box }) => sum + box.marginTop + box.height + box.marginBottom + gap, 0);
  return height < cut ? height : 0;
}

function splitView(view: FlowView, room: Room): SplitNode {
  const kept = withPlacesKept(view, room.parent.style);
  const node = withTopsKept({
    ...kept,
    style: withRowGapResolved(kept),
    children: anchorChildren(kept),
  });
  const height = room.height - node.box.top;
  const whole = node.children;
  const remainder = hasOwnHeight(node) ? 'keep' : room.remainder;
  const children = splitChildren(whole, {
    ...room,
    parent: node,
    height,
    anchor: 'view',
    remainder,
  });
  const contentBottom = node.box.height - node.box.paddingBottom - node.box.borderBottomWidth;
  const outputFits =
    !hasNextPage(children) &&
    node.children.every(
      (child) =>
        isFixed(child) ||
        !overruns(child.box.top + child.box.height + child.box.marginBottom, height),
    );
  const isUncut = node.dynamic !== undefined && outputFits;
  const { justifyContent, columnGap } = view.style;
  const spacing = isUncut ? { justifyContent, columnGap } : {};
  const isAskedAgain = isUncut && height < contentBottom;
  const content = node.children.filter((child) => !isFixed(child) && isInFlow(child));
  const isSized = hasOwnHeight(node);
  const startsLater = content.every(
    (child) => contentTop(child) >= height || fitsNothing(child, { ...room, height }),
  );
  const isLeftEmpty = room.first === 'mustStay' && isSized && children.current.every(isFixed);
  const isEmptyHere =
    room.first !== 'mayMove' &&
    !isRowStyle(node.style) &&
    (isLeftEmpty || (startsLater && (isSized || contentArea(node.box).top > 0)));
  const above = aboveCut(node, height);
  const restTop = startOfRest(children.next, height);
  const repeated = heightRepeatedBefore(node, restTop);
  const start = restTop - repeated;
  const below = belowCut(node, start);
  const placed = new Set(whole.filter(isPlaced));
  const endsHere = remainder === 'drop' && children.oversized.length > 0 && !hasNextPage(children);
  const isTopKept = node.style.flexDirection === 'column-reverse' && !hasOwnHeight(node);
  const isSpreadOut = justifyContent === 'space-between' && !isRowStyle(view.style);
  return {
    current: {
      ...above,
      style: {
        ...above.style,
        ...spacing,
        ...(isTopKept ? { justifyContent: 'flex-end' } : {}),
      },
      children: isUncut ? view.children : keepAnchored(children.current, node),
      dynamic: isUncut ? node.dynamic : undefined,
    },
    next: endsHere
      ? undefined
      : {
          ...below,
          style: {
            ...below.style,
            ...spacing,
            ...(isSpreadOut ? { justifyContent } : {}),
          },
          split: true,
          dynamic: isAskedAgain ? node.dynamic : undefined,
          children: isAskedAgain
            ? view.children
            : children.next.map((child) =>
                placed.has(child)
                  ? raiseAnchored(child, { start, repeated })
                  : belowRepeated(child, repeated),
              ),
        },
    oversized: children.oversized,
    placed: children.placed || isEmptyHere || content.length === 0,
  };
}

function splitNode(whole: Flow, room: Room): SplitNode | undefined {
  if (!canWrap(whole)) {
    return undefined;
  }
  const node = withBasisKept(whole, room.parent);
  switch (node._tag) {
    case 'View':
      return splitView(node, room);
    case 'Text':
      return {
        ...splitText(node, room.height, room.first === 'mustStay'),
        oversized: [],
      };
    case 'Image':
      return undefined;
  }
}

function emptyColumn({ style, box, corners }: Flow, cut: number): Flow {
  const { marginLeft, marginRight, flexGrow, flexShrink } = style;
  const { width } = box;
  return {
    _tag: 'View',
    style: { width, marginLeft, marginRight, flexGrow, flexShrink },
    meta: { debug: false, id: undefined, link: undefined, bookmark: undefined },
    placement: { _tag: 'Flowing', break: false, wrap: true, minPresenceAhead: 0 },
    box: {
      ...box,
      top: cut,
      height: 0,
      marginTop: 0,
      marginBottom: 0,
      paddingTop: 0,
      paddingRight: 0,
      paddingBottom: 0,
      paddingLeft: 0,
    },
    corners,
    clearance: undefined,
    pinned: undefined,
    dynamic: undefined,
    background: undefined,
    split: true,
    children: [],
  };
}

function contentTop(node: Flow): number {
  const inside =
    node._tag === 'View' && canWrap(node) ? node.children.filter(isInFlow).map(contentTop) : [];
  return node.box.top + (inside.length === 0 ? 0 : Math.min(...inside));
}

function fitsNothing(node: Flow, room: Pick<Room, 'height' | 'fullPageHeight'>): boolean {
  if (node._tag === 'Text') {
    const line = node.text.lines[0];
    return (
      line !== undefined &&
      line.box.height <= room.fullPageHeight &&
      overruns(drawnTop(node) + line.box.height, room.height)
    );
  }
  const inside = node._tag === 'View' && canWrap(node) ? node.children.filter(isInFlow) : [];
  const height = room.height - node.box.top;
  return inside.length > 0 && inside.every((child) => fitsNothing(child, { ...room, height }));
}

function emptyPart(node: Flow, room: Room): Split | undefined {
  if (node._tag !== 'View' || !canWrap(node) || !isInFlow(node) || node.box.top >= room.height) {
    return undefined;
  }
  const { current, next, oversized } = splitView(node, room);
  return { current: [current], next: next === undefined ? [] : [next], oversized, placed: true };
}

function splitLine(
  nodes: ReadonlyArray<Flow>,
  room: Room,
): Split & { readonly continues: boolean } {
  const isColumn = (node: Flow) => !isApart(node, room);
  const breakAt =
    room.first === 'mayMove'
      ? nodes.findIndex((node) => isColumn(node) && mustBreakBefore(node))
      : -1;
  const isAfterBreak = (index: number) => breakAt !== -1 && index >= breakAt;
  const startsBelow = (node: Flow) => contentTop(node) >= room.height;
  const floats = nodes.filter((node) => isFloating(node) && endsOnPage(node, room.height));
  const isFloatEnough = room.first === 'mustStay' && (floats.length > 0 || hasClearance(nodes));
  const isTooLow = (node: Flow) => startsBelow(node) || fitsNothing(node, room);
  const isAnyStarted =
    isFloatEnough || nodes.some((node) => isInFlow(node) && !isFixed(node) && !isTooLow(node));
  const mustWait = (node: Flow) =>
    isTooLow(node) || floats.some((float) => startsUnder(drawnTop(node), float));
  const roomFor = (node: Flow): Room =>
    room.first === 'mustStay' && isAnyStarted && isInFlow(node) && mustWait(node)
      ? { ...room, first: 'splitsApart' }
      : room;
  const tried = nodes.map((node, index) => ({
    node,
    split:
      isAfterBreak(index) && !isFixed(node) && isColumn(node)
        ? { current: [], next: [withoutBreak(node)], oversized: [], placed: false }
        : splitNodes([node], roomFor(node)),
  }));
  const placed = isFloatEnough || tried.some(({ node, split }) => isColumn(node) && split.placed);
  const isColumnLeftOut = tried.some(
    ({ node, split }, index) =>
      (isInFlow(node) || isFloating(node)) &&
      !isFixed(node) &&
      !isAfterBreak(index) &&
      !split.placed &&
      !startsBelow(node),
  );
  if (placed && isColumnLeftOut && room.first === 'mayMove') {
    return { ...splitRest(nodes, room, withoutBreak), placed: false, continues: true };
  }
  const columns = tried.map((column, index) =>
    placed && !column.split.placed && !isAfterBreak(index)
      ? { ...column, split: emptyPart(column.node, roomFor(column.node)) ?? column.split }
      : column,
  );
  const continues = columns.some(({ node, split }) => isColumn(node) && hasNextPage(split));
  const orEmpty = (part: ReadonlyArray<Flow>, node: Flow) =>
    part.length === 0 && placed && isInFlow(node) ? [emptyColumn(node, room.height)] : part;
  const restOf = ({ node, split }: (typeof columns)[number]) => {
    const { next } =
      split.next.length === 0 && split.oversized.length > 0
        ? splitNodes([node], { ...roomFor(node), remainder: 'keep' })
        : split;
    return orEmpty(next, node);
  };
  return {
    current: columns.flatMap(({ node, split }) => orEmpty(split.current, node)),
    next: columns.flatMap((column) => (continues ? restOf(column) : column.split.next)),
    oversized: columns.flatMap(({ split }) => split.oversized),
    placed,
    continues,
  };
}

function splitRow(nodes: ReadonlyArray<Flow>, room: Room): Split {
  const parts: Array<Omit<Split, 'placed'>> = [];
  const lines = linesOf(nodes, room.parent.style);
  const isReversed = room.parent.style.flexWrap === 'wrap-reverse';
  let placed = false;
  let isCut = false;
  for (const line of isReversed ? lines.toReversed() : lines) {
    if (isCut) {
      parts.push(splitRest(line, room));
      continue;
    }
    const split = splitLine(line, { ...room, first: placed ? 'mayMove' : room.first });
    parts.push(split);
    placed ||= split.placed;
    isCut = split.continues;
  }
  const ordered = isReversed ? parts.toReversed() : parts;
  return {
    current: ordered.flatMap((part) => part.current),
    next: ordered.flatMap((part) => part.next),
    oversized: ordered.flatMap((part) => part.oversized),
    placed,
  };
}

function isApart(node: Flow, { anchor }: Room) {
  return anchor === 'view' && isPlaced(node);
}

function belowRepeated(child: Flow, repeated: number): Flow {
  const { style } = child;
  return isPlaced(child)
    ? { ...child, style: { ...style, top: Math.min(numberOrZero(style.top), repeated) } }
    : child;
}

function splitPlaced(
  child: Flow,
  room: Room,
  whenTooLow: 'mayMove' | 'mustStay' = 'mayMove',
): Split {
  const { top, height } = child.box;
  const whole = { current: [child], next: [], oversized: [], placed: true };
  const moved = { current: [], next: [child], oversized: [], placed: false };
  if (top >= room.height) {
    return moved;
  }
  if (!overruns(top + height, room.height)) {
    return whole;
  }
  if (!canWrap(child) && height > room.fullPageHeight) {
    return isStretched(child)
      ? { ...whole, current: [{ ...child, style: { ...child.style, height: room.height - top } }] }
      : { ...whole, oversized: [child] };
  }
  const first = top <= 0 ? room.first : 'mayMove';
  const split = splitNode(child, { ...room, first });
  const startsBelow = contentTop(child) >= room.height || height > room.fullPageHeight;
  const followsParent = isStretched(child) && first !== 'mustStay';
  if (split !== undefined && (split.placed || startsBelow || followsParent)) {
    return {
      ...split,
      current: [split.current],
      next:
        split.next === undefined
          ? []
          : [
              {
                ...split.next,
                style: {
                  ...split.next.style,
                  top: Math.max(0, top - child.box.marginTop),
                  bottom: isSet(child.style.top) ? child.style.bottom : undefined,
                },
              },
            ],
    };
  }
  if (whenTooLow === 'mustStay') {
    return { ...whole, oversized: [child] };
  }
  return first === 'mustStay' ? whole : moved;
}

function splitRest(
  nodes: ReadonlyArray<Flow>,
  room: Room,
  move: (node: Flow) => Flow = (node) => node,
): Omit<Split, 'placed'> {
  const parts = nodes.map((node): Omit<Split, 'placed'> => {
    if (isFixed(node)) {
      return { current: [node], next: [node], oversized: [] };
    }
    return isApart(node, room)
      ? splitPlaced(node, room)
      : { current: [], next: [move(node)], oversized: [] };
  });
  return {
    current: parts.flatMap((part) => part.current),
    next: parts.flatMap((part) => part.next),
    oversized: parts.flatMap((part) => part.oversized),
  };
}

function needsNextPage(node: Flow): boolean {
  if (isFixed(node)) {
    return false;
  }
  const isSplit =
    node._tag === 'Text' ? node.split !== 'whole' : node._tag === 'View' && node.split;
  if (node._tag === 'Image' || !isSplit || hasOwnHeight(node)) {
    return true;
  }
  const { paddingBottom, borderBottomWidth } = node.box;
  return (
    paddingBottom + borderBottomWidth > 0 ||
    (node._tag === 'Text'
      ? node.text.lines.length > 0
      : node.dynamic !== undefined || node.children.some(needsNextPage))
  );
}

export function splitChildren(nodes: ReadonlyArray<Flow>, room: Room): Split {
  const split = isRowStyle(room.parent.style) ? splitRow(nodes, room) : splitNodes(nodes, room);
  const endsHere =
    room.remainder === 'drop' && split.oversized.length > 0 && !split.next.some(needsNextPage);
  return endsHere ? { ...split, next: split.next.filter(isFixed) } : split;
}

function splitNodes(nodes: ReadonlyArray<Flow>, room: Room): Split {
  const repeated = heightsRepeatedAfter(nodes, room.parent.style, room.fullPageHeight);
  if (room.parent.style.flexDirection !== 'column-reverse') {
    return splitDownwards(nodes, repeated, room);
  }
  const split = splitDownwards(nodes.toReversed(), repeated.toReversed(), room);
  return { ...split, current: split.current.toReversed(), next: split.next.toReversed() };
}

function drawnTop(node: Flow) {
  const isTextWithLines = node._tag === 'Text' && node.text.lines.length > 0;
  return node.box.top + (isTextWithLines ? contentArea(node.box).top + spaceAboveLines(node) : 0);
}

function startsUnder(top: number, { box, placement }: Flow) {
  const bottom = box.top + box.height + box.marginBottom;
  return placement._tag !== 'Fixed' && !overruns(bottom, top);
}

function endsOnPage(node: Flow, height: number) {
  const { top, height: own } = node.box;
  return canWrap(node) ? top < height : !overruns(top + own, height);
}

function splitDownwards(
  nodes: ReadonlyArray<Flow>,
  repeated: ReadonlyArray<number>,
  page: Room,
): Split {
  const floats = nodes.filter((node) => isFloating(node) && endsOnPage(node, page.height));
  const current: Array<Flow> = [];
  const next: Array<Flow> = [];
  const oversized: Array<Flow> = [];
  const mayBeStuck = page.first === 'mustStay' && !hasOwnHeight(page.parent);
  let placed = false;
  let leftOutTop = Infinity;
  let nextPageStarted = false;
  for (const [index, child] of nodes.entries()) {
    if (isFixed(child)) {
      current.push(child);
      next.push(child);
      continue;
    }
    if (isApart(child, page)) {
      const isStuck: boolean = isFloating(child) && !placed && mayBeStuck;
      const apart = splitPlaced(child, page, isStuck ? 'mustStay' : 'mayMove');
      placed ||= isStuck && apart.placed;
      current.push(...apart.current);
      next.push(...apart.next);
      oversized.push(...apart.oversized);
      nextPageStarted ||= apart.current.length === 0;
      if (isFloating(child) && apart.current.length === 0 && child.box.top < page.height) {
        leftOutTop = page.first === 'mustStay' ? Math.min(leftOutTop, child.box.top) : -Infinity;
      }
      continue;
    }
    if (child.box.top >= leftOutTop) {
      next.push(child);
      nextPageStarted = true;
      continue;
    }
    const below = repeated[index] ?? 0;
    const room = {
      ...page,
      height: page.height - below,
      fullPageHeight: page.fullPageHeight - below,
    };
    const rest = () => nodes.slice(index + 1);
    const splitAfter = () => splitRest(rest(), page);
    const isBelowPage = room.height <= child.box.top;
    const top = page.first === 'mustStay' ? drawnTop(child) : child.box.top;
    const isBelowFloat =
      (isBelowPage && page.first === 'mustStay' && child.clearance !== undefined) ||
      floats.some((node) => startsUnder(top, node)) ||
      current.some((node) => isFloating(node) && startsUnder(top, node));
    placed ||= isBelowFloat;
    const isFirst = !isBelowFloat && current.every((node) => isFixed(node) || !isInFlow(node));
    const first = isFirst ? room.first : 'mayMove';
    const mustPlace = first === 'mustStay';
    if (isBelowPage && !mustPlace) {
      next.push(nextPageStarted ? child : withoutBreak(child));
      nextPageStarted = true;
      continue;
    }
    const isOversized = !canWrap(child) && !(child.box.height <= room.fullPageHeight);
    if (isBelowPage || isOversized) {
      const after = splitAfter();
      return {
        current: [...current, child, ...after.current],
        next: [...next, ...after.next],
        oversized: [...oversized, child, ...after.oversized],
        placed: true,
      };
    }
    if (!mustPlace && belongsOnNextPage(child, rest, { height: room.height, first, isFirst })) {
      const after = splitAfter();
      return {
        current: [...current, ...after.current],
        next: [...next, movedToNextPage(child), ...after.next],
        oversized: [...oversized, ...after.oversized],
        placed,
      };
    }
    const bottom = child.box.top + child.box.height;
    if (!overruns(bottom, room.height)) {
      current.push(
        overruns(bottom + child.box.marginBottom, room.height)
          ? { ...child, style: { ...child.style, marginBottom: Math.max(0, room.height - bottom) } }
          : child,
      );
      placed = true;
      continue;
    }
    const split = splitNode(mustPlace ? movedToNextPage(child) : child, { ...room, first });
    if (split === undefined || (!split.placed && mustPlace)) {
      const after = splitAfter();
      return {
        current: [...current, child, ...after.current],
        next: [...next, ...after.next],
        oversized: [...oversized, ...after.oversized],
        placed: true,
      };
    }
    if (!split.placed) {
      const after = splitAfter();
      return {
        current: [...current, ...after.current],
        next: [...next, isFirst ? child : withoutBreak(child), ...after.next],
        oversized: [...oversized, ...after.oversized],
        placed,
      };
    }
    current.push(split.current);
    if (split.next !== undefined) {
      next.push(split.next);
      nextPageStarted ||= isInFlow(child);
    }
    oversized.push(...split.oversized);
    placed = true;
  }
  return { current, next, oversized, placed };
}

export function placeFirstWhole(nodes: ReadonlyArray<Flow>): Split {
  const first = nodes.findIndex((node) => !isFixed(node));
  return {
    current: nodes.filter((node, index) => index <= first || isFixed(node)),
    next: nodes.filter((node, index) => index > first || isFixed(node)),
    oversized: nodes.slice(first, first + 1),
    placed: true,
  };
}

export function hasNextPage({ next }: Split) {
  return !next.every(isFixed);
}

export function remainingWork(nodes: ReadonlyArray<Flow>, isRendered = false): number {
  return nodes.reduce((total, node) => {
    if (node.placement._tag === 'Fixed') {
      return total;
    }
    const { wrap } = node.placement;
    const pendingProps = isRendered ? 0 : Number(node.placement.break) + Number(!wrap);
    return total + 1 + workInside(node, isRendered) + pendingProps;
  }, 0);
}

function workInside(node: Flow, isRendered: boolean) {
  switch (node._tag) {
    case 'View':
      return remainingWork(node.children, isRendered || node.dynamic !== undefined);
    case 'Text':
      return node.text.lines.length;
    case 'Image':
      return 0;
  }
}
