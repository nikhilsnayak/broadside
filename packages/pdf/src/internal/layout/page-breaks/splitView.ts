// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/node/splitNode.ts

import type { ResolvedStyle } from '../../style/resolvedStyle.ts';
import { numberOrZero } from '../../style/units.ts';
import { contentArea } from '../box.ts';
import {
  canWrap,
  type Flow,
  type FlowView,
  isFixed,
  isInFlow,
  isAbsoluteOnce,
  isRowStyle,
  isWrapping,
} from '../flow.ts';
import {
  anchorChildren,
  keepAnchored,
  raiseAnchored,
  withBasisKept,
  withRowGapResolved,
} from './anchor.ts';
import { spaceAboveLines, contentTop, fitsNothing } from './contentPosition.ts';
import { withPlacesKept, withTopsKept } from './keepPlaces.ts';
import { aboveCut, belowCut, hasOwnHeight, overruns } from './pageCut.ts';
import { type Split, type SplitNode, type Room, hasNextPage } from './split.ts';
import { splitChildren } from './splitChildren.ts';
import { splitText } from './splitText.ts';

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

interface ViewCut {
  readonly view: FlowView;
  readonly node: FlowView;
  readonly split: Split;
  readonly height: number;
  readonly output: 'fits' | 'cut';
}

function outputOf(
  { dynamic, children }: FlowView,
  split: Split,
  height: number,
): ViewCut['output'] {
  const fits =
    dynamic !== undefined &&
    !hasNextPage(split) &&
    children.every(
      (child) =>
        isFixed(child) ||
        !overruns(child.box.top + child.box.height + child.box.marginBottom, height),
    );
  return fits ? 'fits' : 'cut';
}

function hasNothingToPlace(node: FlowView, split: Split, room: Room) {
  const content = node.children.filter((child) => !isFixed(child) && isInFlow(child));
  if (content.length === 0) {
    return true;
  }
  if (room.firstContent === 'mayMove' || isRowStyle(node.style)) {
    return false;
  }
  const isSized = hasOwnHeight(node);
  if (isSized && room.firstContent === 'mustStay' && split.current.every(isFixed)) {
    return true;
  }
  return (
    (isSized || contentArea(node.box).top > 0) &&
    content.every((child) => contentTop(child) >= room.height || fitsNothing(child, room))
  );
}

function viewAbove({ view, node, split, height, output }: ViewCut): FlowView {
  const above = aboveCut(node, height);
  if (output === 'fits') {
    const { justifyContent, columnGap } = view.style;
    return {
      ...above,
      style: { ...above.style, justifyContent, columnGap, ...endKept(node) },
      children: view.children,
    };
  }
  return {
    ...above,
    style: { ...above.style, ...endKept(node) },
    children: keepAnchored(split.current, node),
    dynamic: undefined,
  };
}

function endKept(node: FlowView): ResolvedStyle {
  return node.style.flexDirection === 'column-reverse' && !hasOwnHeight(node)
    ? { justifyContent: 'flex-end' }
    : {};
}

function viewBelow({ view, node, split, height, output }: ViewCut): FlowView {
  const restTop = startOfRest(split.next, height);
  const repeated = heightRepeatedBefore(node, restTop);
  const start = restTop - repeated;
  const below = belowCut(node, start);
  const { justifyContent, columnGap } = view.style;
  const isSpreadOut = justifyContent === 'space-between' && !isRowStyle(view.style);
  const style = {
    ...below.style,
    ...(output === 'fits' ? { justifyContent, columnGap } : {}),
    ...(isSpreadOut ? { justifyContent } : {}),
  };
  const contentBottom = node.box.height - node.box.paddingBottom - node.box.borderBottomWidth;
  if (output === 'fits' && height < contentBottom) {
    return { ...below, style, part: 'rest', children: view.children };
  }
  const absolutes = new Set(node.children.filter(isAbsoluteOnce));
  return {
    ...below,
    style,
    part: 'rest',
    dynamic: undefined,
    children: split.next.map((child) =>
      absolutes.has(child)
        ? raiseAnchored(child, { start, repeated })
        : belowRepeated(child, repeated),
    ),
  };
}

function belowRepeated(child: Flow, repeated: number): Flow {
  const { style } = child;
  return isAbsoluteOnce(child)
    ? { ...child, style: { ...style, top: Math.min(numberOrZero(style.top), repeated) } }
    : child;
}

export function splitView(view: FlowView, room: Room): SplitNode {
  const kept = withPlacesKept(view, room.parent.style);
  const node = withTopsKept({
    ...kept,
    style: withRowGapResolved(kept),
    children: anchorChildren(kept),
  });
  const height = room.height - node.box.top;
  const remainder = hasOwnHeight(node) ? 'keep' : room.remainder;
  const inside: Room = { ...room, parent: node, height, inside: 'view', remainder };
  const split = splitChildren(node.children, inside);
  const cut = { view, node, split, height, output: outputOf(node, split, height) };
  const endsHere = remainder === 'drop' && split.oversized.length > 0 && !hasNextPage(split);
  return {
    current: viewAbove(cut),
    next: endsHere ? undefined : viewBelow(cut),
    oversized: split.oversized,
    hasContentOnThisPage: split.hasContentOnThisPage || hasNothingToPlace(node, split, inside),
  };
}

export function splitNode(whole: Flow, room: Room): SplitNode | undefined {
  if (!canWrap(whole)) {
    return undefined;
  }
  const node = withBasisKept(whole, room.parent);
  switch (node._tag) {
    case 'View':
      return splitView(node, room);
    case 'Text':
      return splitText(node, room);
    case 'Image':
      return undefined;
  }
}
