// Ported from react-pdf's layout (packages/layout/src: steps/resolvePageSizes,
// steps/resolveStyles, steps/resolvePagePaddings, steps/resolvePercentHeight,
// steps/resolveInheritance, steps/resolveDimensions, steps/resolvePercentRadius,
// steps/resolveOrigins, steps/resolveZIndex, yoga and node), MIT License, Copyright (c)
// 2017-present Diego Muracciole.

import type { ResolvedStyle } from '../style/resolvedStyle.ts';
import { percent } from '../style/units.ts';
import type { Box, Point, Corners, Radii } from './box.ts';
import type { FlowView, Flow } from './flow.ts';
import type { Laid, LaidView, LaidPage } from './laid.ts';
import type { Sheet } from './preparePage.ts';
import type { Typeset } from './textParagraph.ts';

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

function originOf(style: ResolvedStyle, { left, top, width, height }: Box): Point {
  const offset = (value: number | string | undefined, size: number, axis: string) => {
    const at = value ?? '50%';
    const share = percent(at);
    const resolved = share === undefined ? at : (share / 100) * size;
    if (typeof resolved !== 'number') {
      throw new Error(`Invalid origin offset${axis}: ${resolved}`);
    }
    return resolved;
  };
  return {
    left: left + offset(style.transformOriginX, width, 'X'),
    top: top + offset(style.transformOriginY, height, 'Y'),
  };
}

function radiiOf(corners: Corners, { width, height }: Box): Radii {
  const radius = (value: number | string | undefined) =>
    Math.min(typeof value === 'number' ? value : 0, 0.5 * width, 0.5 * height);
  return {
    topLeft: radius(corners.topLeft),
    topRight: radius(corners.topRight),
    bottomRight: radius(corners.bottomRight),
    bottomLeft: radius(corners.bottomLeft),
  };
}

function finishView(flow: FlowView<Typeset>): LaidView {
  return {
    _tag: 'View',
    style: flow.style,
    meta: flow.meta,
    box: flow.box,
    radii: radiiOf(flow.corners, flow.box),
    origin: originOf(flow.style, flow.box),
    background: flow.background,
    children: flow.children.map(finishNode).toSorted(zIndexOrder),
  };
}

function frameOfFlow(flow: Flow<Typeset>) {
  return {
    style: flow.style,
    meta: flow.meta,
    box: flow.box,
    radii: radiiOf(flow.corners, flow.box),
    origin: originOf(flow.style, flow.box),
  };
}

function finishNode(flow: Flow<Typeset>): Laid {
  switch (flow._tag) {
    case 'View':
      return finishView(flow);
    case 'Image':
      return { _tag: 'Image', ...frameOfFlow(flow), image: flow.image };
    case 'Text':
      return {
        _tag: 'Text',
        ...frameOfFlow(flow),
        lines: flow.text.lines,
        alignOffset: flow.text.alignOffset,
        bookmarks: flow.text.paragraph.bookmarks,
      };
  }
}

export function finishPage(sheet: Sheet, flow: FlowView<Typeset>): LaidPage {
  return {
    ...finishView(flow),
    dpi: sheet.dpi,
  };
}
