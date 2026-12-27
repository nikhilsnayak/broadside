// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/node/getBorderWidth.ts,
//   packages/layout/src/node/getDimension.ts, packages/layout/src/node/getMargin.ts,
//   packages/layout/src/node/getPadding.ts, packages/layout/src/node/getPosition.ts

import { Edge, type Node as YogaNode } from '#yoga';

import type { Box } from './box.ts';

export function boxOf(node: YogaNode): Box {
  return {
    paddingTop: node.getComputedPadding(Edge.Top),
    paddingRight: node.getComputedPadding(Edge.Right),
    paddingBottom: node.getComputedPadding(Edge.Bottom),
    paddingLeft: node.getComputedPadding(Edge.Left),
    marginTop: node.getComputedMargin(Edge.Top),
    marginRight: node.getComputedMargin(Edge.Right),
    marginBottom: node.getComputedMargin(Edge.Bottom),
    marginLeft: node.getComputedMargin(Edge.Left),
    borderTopWidth: node.getComputedBorder(Edge.Top),
    borderRightWidth: node.getComputedBorder(Edge.Right),
    borderBottomWidth: node.getComputedBorder(Edge.Bottom),
    borderLeftWidth: node.getComputedBorder(Edge.Left),
    top: node.getComputedTop(),
    left: node.getComputedLeft(),
    width: node.getComputedWidth(),
    height: node.getComputedHeight(),
  };
}
