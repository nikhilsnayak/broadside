// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/steps/resolveFloats.ts,
//   packages/layout/src/steps/resolveTextLayout.ts, packages/layout/src/text/layoutText.ts

import type { ResolvedStyle } from '../style/resolvedStyle.ts';
import { numberOrZero } from '../style/units.ts';
import { type Exclusion, translate } from '../text/exclusion.ts';
import { contentWidth } from './box.ts';
import { floatShape } from './floatShape.ts';
import type { Flow, FlowText, FlowView } from './flow.ts';
import { typeset } from './textParagraph.ts';

type Side = 'left' | 'right';

interface FloatEdge {
  readonly side: Side;
  readonly bottom: number;
}

export function floatSide({ float }: ResolvedStyle): Side | undefined {
  return float === 'left' || float === 'right' ? float : undefined;
}

function moveToSide(child: Flow, parentWidth: number): Flow {
  const { style, box } = child;
  switch (floatSide(style)) {
    case 'left':
      return { ...child, box: { ...box, left: numberOrZero(style.marginLeft) } };
    case 'right': {
      const left = parentWidth - box.width - numberOrZero(style.marginRight);
      return { ...child, box: { ...box, left } };
    }
    case undefined:
      return child;
  }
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
  const marginLeft = numberOrZero(style.marginLeft);
  const marginRight = numberOrZero(style.marginRight);
  return [
    {
      type: 'rect',
      x: box.left - (side === 'right' ? marginLeft : 0),
      y: box.top,
      width: box.width + (side === 'left' ? marginRight : marginLeft),
      height: box.height + numberOrZero(style.marginBottom),
    },
  ];
}

function clearance({ style, box }: Flow, edges: ReadonlyArray<FloatEdge>) {
  const { clear } = style;
  if (clear === undefined || clear === 'none') {
    return 0;
  }
  const cleared = edges.filter(({ side }) => clear === 'both' || clear === side);
  const bottom = Math.max(0, ...cleared.map((edge) => edge.bottom));
  return bottom > box.top ? bottom - box.top : 0;
}

function moveDown(child: Flow, offset: number): Flow {
  return { ...child, box: { ...child.box, top: child.box.top + offset } };
}

function wrapText(flow: FlowText, exclusions: ReadonlyArray<Exclusion>): FlowText {
  const { style, box, text } = flow;
  const contentTop = box.top + box.paddingTop;
  const lines = typeset(style, text.paragraph, {
    width: contentWidth(box),
    height: Infinity,
    exclusions: exclusions.map((exclusion) => translate(exclusion, 0, -contentTop)),
  });
  return { ...flow, text: { ...text, lines } };
}

export function resolveFloats(view: FlowView): FlowView {
  const siblings = view.children.map((child) => moveToSide(child, view.box.width));
  const exclusions = siblings.flatMap(exclusionsOf);
  const edges: Array<FloatEdge> = [];
  let offset = 0;
  const children = siblings.map((sibling): Flow => {
    const side = floatSide(sibling.style);
    if (side !== undefined) {
      const { top, height } = sibling.box;
      edges.push({ side, bottom: top + height + numberOrZero(sibling.style.marginBottom) });
      return sibling._tag === 'View' ? resolveFloats(sibling) : sibling;
    }
    const lowered = moveDown(sibling, offset);
    const extra = clearance(lowered, edges);
    offset += extra;
    const child = moveDown(lowered, extra);
    switch (child._tag) {
      case 'View':
        return resolveFloats(child);
      case 'Image':
        return child;
      case 'Text':
        return edges.length > 0 && !child.split ? wrapText(child, exclusions) : child;
    }
  });
  return { ...view, box: { ...view.box, height: view.box.height + offset }, children };
}
