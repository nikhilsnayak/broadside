// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/node/shouldBreak.ts, packages/layout/src/node/splitNode.ts,
//   packages/layout/src/steps/resolvePagination.ts

import { isSet } from '../style/resolvedStyle.ts';
import { numberOrZero } from '../style/units.ts';
import {
  anchorChildren,
  isStretched,
  keepAnchored,
  type Parent,
  raiseAnchored,
  withBasisKept,
  withRowGapResolved,
} from './anchor.ts';
import { contentArea } from './box.ts';
import { hasClearance } from './floats.ts';
import {
  canWrap,
  type Flow,
  type FlowView,
  isFixed,
  isFloating,
  isInFlow,
  isAbsoluteOnce,
  isRowStyle,
  isWrapping,
  presenceAhead,
} from './flow.ts';
import { linesOf, withPlacesKept, withTopsKept } from './keepPlaces.ts';
import { aboveCut, belowCut, hasOwnHeight, heightsRepeatedAfter, overruns } from './pageCut.ts';
import { splitText } from './splitText.ts';

export interface Split {
  readonly current: ReadonlyArray<Flow>;
  readonly next: ReadonlyArray<Flow>;
  readonly oversized: ReadonlyArray<Flow>;
  readonly hasContentOnThisPage: boolean;
}

export type FirstContent = 'mayMove' | 'splitsApart' | 'mustStay';

interface Room {
  readonly parent: Parent;
  readonly height: number;
  readonly fullPageHeight: number;
  readonly firstContent: FirstContent;
  readonly inside: 'page' | 'view';
  readonly remainder: 'drop' | 'keep';
}

function mustBreakBefore(node: Flow) {
  return node.placement._tag === 'Flowing' && node.placement.break;
}

function lacksPresence(child: Flow, rest: () => ReadonlyArray<Flow>, height: number) {
  const ahead = presenceAhead(child);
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
  {
    height,
    firstContent,
    isFirst,
  }: Pick<Room, 'height' | 'firstContent'> & { readonly isFirst: boolean },
) {
  if (firstContent === 'mayMove' && mustBreakBefore(child)) {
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
  readonly hasContentOnThisPage: boolean;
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
    inside: 'view',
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
  const isLeftEmpty =
    room.firstContent === 'mustStay' && isSized && children.current.every(isFixed);
  const isEmptyHere =
    room.firstContent !== 'mayMove' &&
    !isRowStyle(node.style) &&
    (isLeftEmpty || (startsLater && (isSized || contentArea(node.box).top > 0)));
  const above = aboveCut(node, height);
  const restTop = startOfRest(children.next, height);
  const repeated = heightRepeatedBefore(node, restTop);
  const start = restTop - repeated;
  const below = belowCut(node, start);
  const absolutes = new Set(whole.filter(isAbsoluteOnce));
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
          part: 'rest',
          dynamic: isAskedAgain ? node.dynamic : undefined,
          children: isAskedAgain
            ? view.children
            : children.next.map((child) =>
                absolutes.has(child)
                  ? raiseAnchored(child, { start, repeated })
                  : belowRepeated(child, repeated),
              ),
        },
    oversized: children.oversized,
    hasContentOnThisPage: children.hasContentOnThisPage || isEmptyHere || content.length === 0,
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
        ...splitText(node, room.height, room.firstContent),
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
    part: 'rest',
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
  return {
    current: [current],
    next: next === undefined ? [] : [next],
    oversized,
    hasContentOnThisPage: true,
  };
}

function splitLine(
  nodes: ReadonlyArray<Flow>,
  room: Room,
): Split & { readonly continues: boolean } {
  const isColumn = (node: Flow) => !isSplitAlone(node, room);
  const breakAt =
    room.firstContent === 'mayMove'
      ? nodes.findIndex((node) => isColumn(node) && mustBreakBefore(node))
      : -1;
  const isAfterBreak = (index: number) => breakAt !== -1 && index >= breakAt;
  const startsBelow = (node: Flow) => contentTop(node) >= room.height;
  const floats = nodes.filter((node) => isFloating(node) && endsOnPage(node, room.height));
  const isFloatEnough =
    room.firstContent === 'mustStay' && (floats.length > 0 || hasClearance(nodes));
  const isTooLow = (node: Flow) => startsBelow(node) || fitsNothing(node, room);
  const isAnyStarted =
    isFloatEnough || nodes.some((node) => isInFlow(node) && !isFixed(node) && !isTooLow(node));
  const mustWait = (node: Flow) =>
    isTooLow(node) || floats.some((float) => startsUnder(drawnTop(node), float));
  const roomFor = (node: Flow): Room =>
    room.firstContent === 'mustStay' && isAnyStarted && isInFlow(node) && mustWait(node)
      ? { ...room, firstContent: 'splitsApart' }
      : room;
  const tried = nodes.map((node, index) => ({
    node,
    split:
      isAfterBreak(index) && !isFixed(node) && isColumn(node)
        ? { current: [], next: [withoutBreak(node)], oversized: [], hasContentOnThisPage: false }
        : splitNodes([node], roomFor(node)),
  }));
  const hasContentOnThisPage =
    isFloatEnough || tried.some(({ node, split }) => isColumn(node) && split.hasContentOnThisPage);
  const isColumnLeftOut = tried.some(
    ({ node, split }, index) =>
      (isInFlow(node) || isFloating(node)) &&
      !isFixed(node) &&
      !isAfterBreak(index) &&
      !split.hasContentOnThisPage &&
      !startsBelow(node),
  );
  if (hasContentOnThisPage && isColumnLeftOut && room.firstContent === 'mayMove') {
    return {
      ...splitRest(nodes, room, withoutBreak),
      hasContentOnThisPage: false,
      continues: true,
    };
  }
  const columns = tried.map((column, index) =>
    hasContentOnThisPage && !column.split.hasContentOnThisPage && !isAfterBreak(index)
      ? { ...column, split: emptyPart(column.node, roomFor(column.node)) ?? column.split }
      : column,
  );
  const continues = columns.some(({ node, split }) => isColumn(node) && hasNextPage(split));
  const orEmpty = (part: ReadonlyArray<Flow>, node: Flow) =>
    part.length === 0 && hasContentOnThisPage && isInFlow(node)
      ? [emptyColumn(node, room.height)]
      : part;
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
    hasContentOnThisPage,
    continues,
  };
}

function splitRow(nodes: ReadonlyArray<Flow>, room: Room): Split {
  const parts: Array<Omit<Split, 'hasContentOnThisPage'>> = [];
  const lines = linesOf(nodes, room.parent.style);
  const isReversed = room.parent.style.flexWrap === 'wrap-reverse';
  let hasContentOnThisPage = false;
  let isCut = false;
  for (const line of isReversed ? lines.toReversed() : lines) {
    if (isCut) {
      parts.push(splitRest(line, room));
      continue;
    }
    const split = splitLine(line, {
      ...room,
      firstContent: hasContentOnThisPage ? 'mayMove' : room.firstContent,
    });
    parts.push(split);
    hasContentOnThisPage ||= split.hasContentOnThisPage;
    isCut = split.continues;
  }
  const ordered = isReversed ? parts.toReversed() : parts;
  return {
    current: ordered.flatMap((part) => part.current),
    next: ordered.flatMap((part) => part.next),
    oversized: ordered.flatMap((part) => part.oversized),
    hasContentOnThisPage,
  };
}

function isSplitAlone(node: Flow, { inside }: Room) {
  return inside === 'view' && isAbsoluteOnce(node);
}

function belowRepeated(child: Flow, repeated: number): Flow {
  const { style } = child;
  return isAbsoluteOnce(child)
    ? { ...child, style: { ...style, top: Math.min(numberOrZero(style.top), repeated) } }
    : child;
}

function splitAbsolute(
  child: Flow,
  room: Room,
  whenTooLow: 'mayMove' | 'mustStay' = 'mayMove',
): Split {
  const { top, height } = child.box;
  const whole = { current: [child], next: [], oversized: [], hasContentOnThisPage: true };
  const moved = { current: [], next: [child], oversized: [], hasContentOnThisPage: false };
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
  const firstContent = top <= 0 ? room.firstContent : 'mayMove';
  const split = splitNode(child, { ...room, firstContent });
  const startsBelow = contentTop(child) >= room.height || height > room.fullPageHeight;
  const followsParent = isStretched(child) && firstContent !== 'mustStay';
  if (split !== undefined && (split.hasContentOnThisPage || startsBelow || followsParent)) {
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
  return firstContent === 'mustStay' ? whole : moved;
}

function splitRest(
  nodes: ReadonlyArray<Flow>,
  room: Room,
  move: (node: Flow) => Flow = (node) => node,
): Omit<Split, 'hasContentOnThisPage'> {
  const parts = nodes.map((node): Omit<Split, 'hasContentOnThisPage'> => {
    if (isFixed(node)) {
      return { current: [node], next: [node], oversized: [] };
    }
    return isSplitAlone(node, room)
      ? splitAbsolute(node, room)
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
  if (node._tag === 'Image' || node.part === 'whole' || hasOwnHeight(node)) {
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

function startsUnder(top: number, node: Flow) {
  const { box } = node;
  const bottom = box.top + box.height + box.marginBottom;
  return !isFixed(node) && !overruns(bottom, top);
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
  const mayBeStuck = page.firstContent === 'mustStay' && !hasOwnHeight(page.parent);
  let hasContentOnThisPage = false;
  let leftOutTop = Infinity;
  let nextPageStarted = false;
  for (const [index, child] of nodes.entries()) {
    if (isFixed(child)) {
      current.push(child);
      next.push(child);
      continue;
    }
    if (isSplitAlone(child, page)) {
      const isStuck: boolean = isFloating(child) && !hasContentOnThisPage && mayBeStuck;
      const apart = splitAbsolute(child, page, isStuck ? 'mustStay' : 'mayMove');
      hasContentOnThisPage ||= isStuck && apart.hasContentOnThisPage;
      current.push(...apart.current);
      next.push(...apart.next);
      oversized.push(...apart.oversized);
      nextPageStarted ||= apart.current.length === 0;
      if (isFloating(child) && apart.current.length === 0 && child.box.top < page.height) {
        leftOutTop =
          page.firstContent === 'mustStay' ? Math.min(leftOutTop, child.box.top) : -Infinity;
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
    const top = page.firstContent === 'mustStay' ? drawnTop(child) : child.box.top;
    const isBelowFloat =
      (isBelowPage && page.firstContent === 'mustStay' && child.clearance !== undefined) ||
      floats.some((node) => startsUnder(top, node)) ||
      current.some((node) => isFloating(node) && startsUnder(top, node));
    hasContentOnThisPage ||= isBelowFloat;
    const isFirst = !isBelowFloat && current.every((node) => isFixed(node) || !isInFlow(node));
    const firstContent = isFirst ? room.firstContent : 'mayMove';
    const mustPlace = firstContent === 'mustStay';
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
        hasContentOnThisPage: true,
      };
    }
    if (
      !mustPlace &&
      belongsOnNextPage(child, rest, { height: room.height, firstContent, isFirst })
    ) {
      const after = splitAfter();
      return {
        current: [...current, ...after.current],
        next: [...next, movedToNextPage(child), ...after.next],
        oversized: [...oversized, ...after.oversized],
        hasContentOnThisPage,
      };
    }
    const bottom = child.box.top + child.box.height;
    if (!overruns(bottom, room.height)) {
      current.push(
        overruns(bottom + child.box.marginBottom, room.height)
          ? { ...child, style: { ...child.style, marginBottom: Math.max(0, room.height - bottom) } }
          : child,
      );
      hasContentOnThisPage = true;
      continue;
    }
    const split = splitNode(mustPlace ? movedToNextPage(child) : child, { ...room, firstContent });
    if (split === undefined || (!split.hasContentOnThisPage && mustPlace)) {
      const after = splitAfter();
      return {
        current: [...current, child, ...after.current],
        next: [...next, ...after.next],
        oversized: [...oversized, ...after.oversized],
        hasContentOnThisPage: true,
      };
    }
    if (!split.hasContentOnThisPage) {
      const after = splitAfter();
      return {
        current: [...current, ...after.current],
        next: [...next, isFirst ? child : withoutBreak(child), ...after.next],
        oversized: [...oversized, ...after.oversized],
        hasContentOnThisPage,
      };
    }
    current.push(split.current);
    if (split.next !== undefined) {
      next.push(split.next);
      nextPageStarted ||= isInFlow(child);
    }
    oversized.push(...split.oversized);
    hasContentOnThisPage = true;
  }
  return { current, next, oversized, hasContentOnThisPage };
}

export function placeFirstWhole(nodes: ReadonlyArray<Flow>): Split {
  const first = nodes.findIndex((node) => !isFixed(node));
  return {
    current: nodes.filter((node, index) => index <= first || isFixed(node)),
    next: nodes.filter((node, index) => index > first || isFixed(node)),
    oversized: nodes.slice(first, first + 1),
    hasContentOnThisPage: true,
  };
}

export function hasNextPage({ next }: Split) {
  return !next.every(isFixed);
}

export function remainingWork(
  nodes: ReadonlyArray<Flow>,
  source: 'document' | 'render' = 'document',
): number {
  return nodes.reduce((total, node) => {
    if (node.placement._tag === 'Fixed') {
      return total;
    }
    const { wrap } = node.placement;
    const pendingProps = source === 'render' ? 0 : Number(node.placement.break) + Number(!wrap);
    return total + 1 + workInside(node, source) + pendingProps;
  }, 0);
}

function workInside(node: Flow, source: 'document' | 'render') {
  switch (node._tag) {
    case 'View':
      return remainingWork(node.children, node.dynamic === undefined ? source : 'render');
    case 'Text':
      return node.text.lines.length;
    case 'Image':
      return 0;
  }
}
