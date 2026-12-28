// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/node/shouldBreak.ts,
//   packages/layout/src/steps/resolvePagination.ts

import { canWrap, type Flow, isFixed, isInFlow, presenceAhead } from '../flow.ts';
import type { Room } from './split.ts';

export function mustBreakBefore(node: Flow) {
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

export function belongsOnNextPage(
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

export function withoutBreak(node: Flow): Flow {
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

export function movedToNextPage(node: Flow): Flow {
  const moved = withoutBreak(node);
  return moved.placement._tag === 'Fixed'
    ? moved
    : { ...moved, placement: { ...moved.placement, wrap: node._tag !== 'Image' } };
}
