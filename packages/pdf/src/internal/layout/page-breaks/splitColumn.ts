// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/steps/resolvePagination.ts

import { canWrap, type Flow, isFixed, isFloating, isInFlow } from '../flow.ts';
import { belongsOnNextPage, withoutBreak, movedToNextPage } from './breakBefore.ts';
import { drawnTop, startsUnder, endsOnPage } from './contentPosition.ts';
import { hasOwnHeight, heightsRepeatedAfter, overruns } from './pageCut.ts';
import { type Split, type PageDivision, type Room, joinDivisions, isSplitAlone } from './split.ts';
import { splitAbsolute } from './splitAbsolute.ts';
import { splitNode } from './splitView.ts';

export function splitRest(
  nodes: ReadonlyArray<Flow>,
  room: Room,
  move: (node: Flow) => Flow = (node) => node,
): PageDivision {
  const parts = nodes.map((node): PageDivision => {
    if (isFixed(node)) {
      return { current: [node], next: [node], oversized: [] };
    }
    return isSplitAlone(node, room)
      ? splitAbsolute(node, room)
      : { current: [], next: [move(node)], oversized: [] };
  });
  return joinDivisions(parts);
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
    const stopWith = (part: Partial<PageDivision>) =>
      joinDivisions([
        { current, next, oversized },
        { current: [], next: [], oversized: [], ...part },
        splitRest(rest(), page),
      ]);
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
      return {
        ...stopWith({ current: [child], oversized: [child] }),
        hasContentOnThisPage: true,
      };
    }
    if (
      !mustPlace &&
      belongsOnNextPage(child, rest, { height: room.height, firstContent, isFirst })
    ) {
      return { ...stopWith({ next: [movedToNextPage(child)] }), hasContentOnThisPage };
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
      return { ...stopWith({ current: [child] }), hasContentOnThisPage: true };
    }
    if (!split.hasContentOnThisPage) {
      return {
        ...stopWith({ next: [isFirst ? child : withoutBreak(child)] }),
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

export function splitColumn(nodes: ReadonlyArray<Flow>, room: Room): Split {
  const repeated = heightsRepeatedAfter(nodes, room.parent.style, room.fullPageHeight);
  if (room.parent.style.flexDirection !== 'column-reverse') {
    return splitDownwards(nodes, repeated, room);
  }
  const split = splitDownwards(nodes.toReversed(), repeated.toReversed(), room);
  return { ...split, current: split.current.toReversed(), next: split.next.toReversed() };
}
