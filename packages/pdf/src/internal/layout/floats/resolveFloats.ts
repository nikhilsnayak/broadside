// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/steps/resolveFloats.ts,
//   packages/layout/src/steps/resolveTextLayout.ts, packages/layout/src/text/layoutText.ts

import { hasAutoHeight, isSet, type ResolvedStyle } from '../../style/resolvedStyle.ts';
import { isPercent } from '../../style/units.ts';
import { type Exclusion, translate } from '../../text/exclusion.ts';
import { type Box, type Clearance, contentArea, extraMargin } from '../box.ts';
import {
  type Flow,
  type FlowText,
  type FlowView,
  isInFlow,
  isRowStyle,
  isStretched,
  topOf,
} from '../flow.ts';
import type { Clearing } from '../restyle.ts';
import { rounding } from '../rounding.ts';
import { linesOf } from '../rowLines.ts';
import { heightLimit, textHeight, paragraphLeft, typesetBeside } from '../textParagraph.ts';
import { floatShape } from './floatShape.ts';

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
      (child._tag === 'Text' && child.wrapsFloats),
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
  const inTheWay = edges.filter(({ side }) => clear === 'both' || clear === side);
  return Math.max(...inTheWay.map(({ bottom }) => bottom - box.top));
}

function movedBelowFloats(node: Flow, parent: FlowView, edges: ReadonlyArray<FloatEdge>): Flow {
  const { box, clearance } = node;
  const { marginTop } = box;
  const distance = distanceBelow(node, edges);
  if (clearance === undefined) {
    return distance < rounding
      ? node
      : pushed(node, distance, { extra: distance, reach: 'floats' });
  }
  if (clearance._tag === 'GaveUp') {
    return { ...moveDown(node, Math.max(0, distance)), clearance: { _tag: 'GaveUp', marginTop } };
  }
  const { extra, missing, reach } = clearance;
  const isUnmoved = missing >= rounding && distance >= missing - rounding;
  if (isUnmoved && reach === 'beyondParent') {
    return { ...moveDown(node, Math.max(0, distance)), clearance: { _tag: 'GaveUp', marginTop } };
  }
  if (isUnmoved) {
    const beyond = Math.max(extra, contentArea(parent.box).height - box.height) + distance;
    return pushed(node, distance, { extra: beyond, reach: 'beyondParent' });
  }
  if (Math.abs(distance) < rounding) {
    return pushed(node, 0, { extra, reach });
  }
  const wanted = Math.max(0, extra + distance);
  return pushed(node, wanted - extra, { extra: wanted, reach });
}

function pushed(
  node: Flow,
  moved: number,
  { extra, reach }: Pick<Extract<Clearance, { readonly _tag: 'Pushed' }>, 'extra' | 'reach'>,
): Flow {
  const { marginTop } = node.box;
  return {
    ...moveDown(node, moved),
    clearance:
      extra > 0
        ? { _tag: 'Pushed', marginTop, extra, missing: Math.max(0, moved), reach }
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
  return extraMargin(after.clearance) - extraMargin(before.clearance);
}

function growth(before: Flow, after: Flow) {
  return before._tag === 'Text' && after._tag === 'Text' && hasAutoHeight(after.style)
    ? textHeight(after.text) - textHeight(before.text)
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
  if (node._tag !== 'Text' || !node.wrapsFloats) {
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

export function hasSettled(before: FlowView, after: FlowView, clearing: Clearing): boolean {
  return before.children.every((child, index) => {
    const other = after.children[index];
    if (other === undefined || Math.abs(growth(child, other)) >= rounding) {
      return false;
    }
    if (clearing === 'belowFloats' && Math.abs(addedClearance(child, other)) >= rounding) {
      return false;
    }
    return child._tag !== 'View' || other._tag !== 'View' || hasSettled(child, other, clearing);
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
  const minHeight = shrinking === 'keepsHeight' ? textHeight(text) : text.minHeight;
  const area = { width, height, exclusions: beside, minHeight };
  const paragraph = child.part === 'rest' ? paragraphLeft(text) : text.paragraph;
  return {
    ...child,
    wrapsFloats: true,
    text: { paragraph, ...typesetBeside(style, paragraph, area) },
  };
}

export function resolveFloats(view: FlowView, shrinking: Shrinking): FlowView {
  const atSides = view.children.map((child) => moveToSide(child, view.box));
  const exclusions = atSides.flatMap(exclusionsOf);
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
    const child = movedBelowFloats(moveDown(sibling, offset), view, edges);
    switch (child._tag) {
      case 'View':
        return resolveFloats(child, shrinking);
      case 'Image':
        return child;
      case 'Text':
        return (edges.length > 0 || child.wrapsFloats) && child.part !== 'ended'
          ? wrapText(child, exclusions, shrinking)
          : child;
    }
  };
  const isRow = isRowStyle(view.style);
  const lines = isRow ? linesOf(atSides, view.style) : atSides.map((child) => [child]);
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
