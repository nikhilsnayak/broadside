// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/node/getOrigin.ts, packages/layout/src/steps/resolveOrigins.ts,
//   packages/layout/src/steps/resolveZIndex.ts, packages/render/src/operations/clipNode.ts,
//   packages/render/src/primitives/renderBorders.ts

import type { ResolvedStyle } from '../style/resolvedStyle.ts';
import { fixedPercent, numberOrZero } from '../style/units.ts';
import type { Box, Corners, Point, Radii } from './box.ts';
import type { Flow, FlowView } from './flow.ts';
import type { Laid, LaidPage, LaidView } from './laid.ts';

function zIndexOrder(a: Laid, b: Laid) {
  const za = a.style.zIndex;
  const zb = b.style.zIndex;
  if (!za && !zb) {
    return 0;
  }
  if (!za) {
    return 1;
  }
  if (!zb) {
    return -1;
  }
  return zb - za;
}

function originOffset(axis: 'X' | 'Y', style: ResolvedStyle, size: number) {
  const offset = fixedPercent(style[`transformOrigin${axis}`] ?? '50%', size);
  if (typeof offset !== 'number') {
    throw new Error(`Invalid origin offset${axis}: ${offset}`);
  }
  return offset;
}

function originOf(style: ResolvedStyle, { left, top, width, height }: Box): Point {
  return {
    left: left + originOffset('X', style, width),
    top: top + originOffset('Y', style, height),
  };
}

function radiiOf(corners: Corners, { width, height }: Box): Radii {
  const radius = (value: number | string | undefined) =>
    Math.min(numberOrZero(value), 0.5 * width, 0.5 * height);
  return {
    topLeft: radius(corners.topLeft),
    topRight: radius(corners.topRight),
    bottomRight: radius(corners.bottomRight),
    bottomLeft: radius(corners.bottomLeft),
  };
}

function laidFrame({ style, meta, box, corners }: Flow) {
  return { style, meta, box, radii: radiiOf(corners, box), origin: originOf(style, box) };
}

function finishView(flow: FlowView): LaidView {
  return {
    _tag: 'View',
    ...laidFrame(flow),
    background: flow.background,
    children: flow.children.map(finishNode).toSorted(zIndexOrder),
  };
}

function finishNode(flow: Flow): Laid {
  switch (flow._tag) {
    case 'View':
      return finishView(flow);
    case 'Image':
      return { _tag: 'Image', ...laidFrame(flow), image: flow.image };
    case 'Text':
      return {
        _tag: 'Text',
        ...laidFrame(flow),
        lines: flow.text.lines,
        alignOffset: flow.text.alignOffset,
        bookmarks: flow.text.paragraph.bookmarks,
      };
  }
}

export function finishPage(flow: FlowView, dpi: number): LaidPage {
  return { ...finishView(flow), dpi };
}
