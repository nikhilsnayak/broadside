// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/node/getOrigin.ts, packages/layout/src/steps/resolveOrigins.ts,
//   packages/render/src/operations/clipNode.ts,
//   packages/render/src/primitives/renderBorders.ts

import type { ResolvedStyle } from '../style/resolvedStyle.ts';
import { fixedPercent, numberOrZero } from '../style/units.ts';
import { alignFactor } from '../text/finishLines.ts';
import { type Box, contentArea, type Corners, type Point, type Radii } from './box.ts';
import type { Flow, FlowText, FlowView } from './flow.ts';
import type { Laid, LaidPage, LaidView } from './laid.ts';
import { rounding } from './rounding.ts';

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
    children: flow.children.map(finishNode),
  };
}

function linesStart({
  box,
  style,
  text: { limit, top: linesTop, width: linesWidth },
}: FlowText): Point {
  const { left, top, width: contentWidth } = contentArea(box);
  const width = Math.abs(contentWidth - linesWidth) < rounding ? linesWidth : contentWidth;
  return {
    left: box.left + left - (limit - width) * alignFactor(style.textAlign),
    top: box.top + top - linesTop,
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
        linesStart: linesStart(flow),
        bookmarks: flow.text.paragraph.bookmarks,
      };
  }
}

export function finishPage(flow: FlowView, dpi: number): LaidPage {
  return { ...finishView(flow), dpi };
}
