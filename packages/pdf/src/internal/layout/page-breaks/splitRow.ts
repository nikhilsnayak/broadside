import { hasClearance } from '../floats/resolveFloats.ts';
import { canWrap, type Flow, isFixed, isFloating, isInFlow } from '../flow.ts';
import { linesOf } from '../rowLines.ts';
import { mustBreakBefore, withoutBreak } from './breakBefore.ts';
import { drawnTop, contentTop, fitsNothing, startsUnder, endsOnPage } from './contentPosition.ts';
import {
  type Split,
  type PageDivision,
  type Room,
  hasNextPage,
  isSplitAlone,
  joinDivisions,
} from './split.ts';
import { splitColumn, splitRest } from './splitColumn.ts';
import { splitView } from './splitView.ts';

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
        : splitColumn([node], roomFor(node)),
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
        ? splitColumn([node], { ...roomFor(node), remainder: 'keep' })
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

export function splitRow(nodes: ReadonlyArray<Flow>, room: Room): Split {
  const parts: Array<PageDivision> = [];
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
  return { ...joinDivisions(ordered), hasContentOnThisPage };
}
