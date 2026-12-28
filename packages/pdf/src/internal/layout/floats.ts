// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/steps/resolveFloats.ts,
//   packages/layout/src/steps/resolveTextLayout.ts, packages/layout/src/text/layoutText.ts

import { hasAutoHeight, isSet, type ResolvedStyle } from '../style/resolvedStyle.ts';
import { type Exclusion, translate } from '../text/exclusion.ts';
import { isPercent, isStretched, topOf } from './anchor.ts';
import { type Box, type Clearance, contentArea } from './box.ts';
import { floatShape } from './floatShape.ts';
import { type Flow, type FlowText, type FlowView, isInFlow, isRowStyle } from './flow.ts';
import { linesOf } from './keepPlaces.ts';
import type { Clearing } from './restyle.ts';
import { rounding } from './rounding.ts';
import { heightLimit, heightOf, paragraphLeft, typesetBeside } from './textParagraph.ts';

type Side = 'left' | 'right';

interface FloatEdge {
  readonly side: Side;
  readonly bottom: number;
}

function floatSide({ float }: ResolvedStyle): Side | undefined {
  return float === 'left' || float === 'right' ? float : undefined;
}

function moveToSide(child: Flow, parent: Box): Flow {
  const { style, box } = child;
  const side = floatSide(style);
  if (side === undefined || isSet(style.left) || isSet(style.right)) {
    return child;
  }
  const content = contentArea(parent);
  const left =
    side === 'left'
      ? content.left + box.marginLeft
      : content.left + content.width - box.marginRight - box.width;
  return { ...child, box: { ...box, left } };
}

export function hasFloats({ children }: FlowView): boolean {
  return children.some(
    (child) =>
      floatSide(child.style) !== undefined ||
      (child._tag === 'View' && hasFloats(child)) ||
      (child._tag === 'Text' && child.besideFloats),
  );
}

function exclusionsOf({ style, box }: Flow): ReadonlyArray<Exclusion> {
  const side = floatSide(style);
  if (side === undefined) {
    return [];
  }
  if (style.shapeOutside !== undefined) {
    const shape = translate(floatShape(style.shapeOutside, box), box.left, box.top);
    return [{ ...shape, extend: side }];
  }
  const { marginLeft, marginRight, marginBottom } = box;
  return [
    {
      type: 'rect',
      x: box.left - (side === 'right' ? marginLeft : 0),
      y: box.top,
      width: box.width + (side === 'left' ? marginRight : marginLeft),
      height: box.height + marginBottom,
    },
  ];
}

function distanceBelow({ style, box }: Flow, edges: ReadonlyArray<FloatEdge>) {
  const { clear } = style;
  const cleared = edges.filter(({ side }) => clear === 'both' || clear === side);
  return Math.max(...cleared.map(({ bottom }) => bottom - box.top));
}

function cleared(node: Flow, parent: FlowView, edges: ReadonlyArray<FloatEdge>): Flow {
  const { box, clearance } = node;
  const distance = distanceBelow(node, edges);
  const { marginTop } = box;
  if (clearance === undefined) {
    return distance < rounding
      ? node
      : withClearance(node, distance, { marginTop, extra: distance, push: 'first' });
  }
  const { extra, missing, push } = clearance;
  const isUnmoved = missing >= rounding && distance >= missing - rounding;
  if (push === 'gaveUp' || (push === 'beyondParent' && isUnmoved)) {
    return withClearance(node, Math.max(0, distance), { marginTop, extra: 0, push: 'gaveUp' });
  }
  if (isUnmoved) {
    const beyond = Math.max(extra, contentArea(parent.box).height - box.height) + distance;
    return withClearance(node, distance, { marginTop, extra: beyond, push: 'beyondParent' });
  }
  if (Math.abs(distance) < rounding) {
    return withClearance(node, 0, clearance);
  }
  const wanted = Math.max(0, extra + distance);
  return withClearance(node, wanted - extra, { marginTop, extra: wanted, push });
}

function withClearance(node: Flow, moved: number, clearance: Omit<Clearance, 'missing'>): Flow {
  return {
    ...moveDown(node, moved),
    clearance:
      clearance.extra > 0 || clearance.push === 'gaveUp'
        ? { ...clearance, missing: Math.max(0, moved) }
        : undefined,
  };
}

function moveDown(child: Flow, offset: number): Flow {
  return { ...child, box: { ...child.box, top: child.box.top + offset } };
}

export function hasClearance(nodes: ReadonlyArray<Flow>): boolean {
  return nodes.some(
    (node) => node.clearance !== undefined || (node._tag === 'View' && hasClearance(node.children)),
  );
}

function addedClearance(before: Flow, after: Flow) {
  return (after.clearance?.extra ?? 0) - (before.clearance?.extra ?? 0);
}

function growth(before: Flow, after: Flow) {
  return before._tag === 'Text' && after._tag === 'Text' && hasAutoHeight(after.style)
    ? heightOf(after.text) - heightOf(before.text)
    : 0;
}

function pinnedFloat(child: Flow, view: FlowView): Flow {
  const { style, box } = child;
  if (floatSide(style) === undefined || child.pinned !== undefined) {
    return child;
  }
  const height = followsHeight(child) ? box.height : undefined;
  return { ...child, pinned: { top: topOf(child, view), height } };
}

function followsHeight(child: Flow) {
  return isPercent(child.style.height) || isStretched(child);
}

export function pinFloats(view: FlowView): FlowView {
  return {
    ...view,
    children: view.children.map((child) =>
      pinnedFloat(child._tag === 'View' ? pinFloats(child) : child, view),
    ),
  };
}

function hasLinePushedBelow(node: Flow, float: Flow) {
  if (node._tag !== 'Text' || !node.besideFloats) {
    return false;
  }
  const { lines, top } = node.text;
  const start = node.box.top + contentArea(node.box).top - top;
  const bottom = float.box.top + float.box.height + float.box.marginBottom - rounding;
  return lines.some(({ box }, index) => {
    const before = lines[index - 1]?.box;
    const end = before === undefined ? top : before.y + before.height;
    return start + end < bottom && start + box.y >= bottom;
  });
}

export function isSettled(before: FlowView, after: FlowView, clearing: Clearing): boolean {
  return before.children.every((child, index) => {
    const other = after.children[index];
    if (other === undefined || Math.abs(growth(child, other)) >= rounding) {
      return false;
    }
    if (clearing === 'belowFloats' && Math.abs(addedClearance(child, other)) >= rounding) {
      return false;
    }
    return child._tag !== 'View' || other._tag !== 'View' || isSettled(child, other, clearing);
  });
}

export type Shrinking = 'mayShrink' | 'keepsHeight';

function wrapText(
  child: FlowText,
  exclusions: ReadonlyArray<Exclusion>,
  shrinking: Shrinking,
): FlowText {
  const { style, box, text } = child;
  const { left, top, width, height: offered } = contentArea(box);
  const height = heightLimit(style, offered, () => box.height - offered);
  const beside = exclusions.map((shape) => translate(shape, -box.left - left, -box.top - top));
  const minHeight = shrinking === 'keepsHeight' ? heightOf(text) : text.minHeight;
  const area = { width, height, exclusions: beside, minHeight };
  const paragraph = child.split === 'rest' ? paragraphLeft(text) : text.paragraph;
  return {
    ...child,
    besideFloats: true,
    text: { paragraph, ...typesetBeside(style, paragraph, area) },
  };
}

export function resolveFloats(view: FlowView, shrinking: Shrinking): FlowView {
  const placed = view.children.map((child) => moveToSide(child, view.box));
  const exclusions = placed.flatMap(exclusionsOf);
  const edges: Array<FloatEdge> = [];
  const place = (sibling: Flow, offset: number): Flow => {
    const side = floatSide(sibling.style);
    if (side !== undefined) {
      const { top, height, marginBottom } = sibling.box;
      edges.push({ side, bottom: top + height + marginBottom });
      return sibling._tag === 'View' ? resolveFloats(sibling, shrinking) : sibling;
    }
    if (!isInFlow(sibling)) {
      return sibling._tag === 'View' ? resolveFloats(sibling, shrinking) : sibling;
    }
    const child = cleared(moveDown(sibling, offset), view, edges);
    switch (child._tag) {
      case 'View':
        return resolveFloats(child, shrinking);
      case 'Image':
        return child;
      case 'Text':
        return (edges.length > 0 || child.besideFloats) && child.split !== 'ended'
          ? wrapText(child, exclusions, shrinking)
          : child;
    }
  };
  const isRow = isRowStyle(view.style);
  const lines = isRow ? linesOf(placed, view.style) : placed.map((child) => [child]);
  const isReversed = view.style.flexDirection === 'column-reverse';
  let offset = 0;
  const children = lines.flatMap((line) => {
    const resolved = line.map((child) => place(child, offset));
    if (isReversed) {
      return resolved;
    }
    const offsets = resolved.flatMap((child, index) => {
      const before = line[index];
      return before === undefined || !isInFlow(child)
        ? []
        : [child.box.top - before.box.top + (isRow ? 0 : growth(before, child))];
    });
    offset = offsets.length === 0 ? offset : Math.max(...offsets);
    return resolved;
  });
  return {
    ...view,
    children: children.map((child) =>
      followsHeight(child) && children.some((node) => hasLinePushedBelow(node, child))
        ? pinnedFloat(child, view)
        : child,
    ),
  };
}
