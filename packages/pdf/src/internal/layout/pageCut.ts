// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/node/splitNode.ts,
//   packages/layout/src/steps/resolvePagination.ts, packages/layout/src/text/splitText.ts

import type { FlowText, FlowView } from './flow.ts';

const safetyThreshold = 0.001;

export function overruns(bottom: number, height: number) {
  return height + safetyThreshold < bottom;
}

export function withoutBottomEdge<Node extends FlowText | FlowView>(node: Node): Node {
  return {
    ...node,
    style: {
      ...node.style,
      marginBottom: 0,
      paddingBottom: 0,
      borderBottomWidth: 0,
      borderBottomLeftRadius: 0,
      borderBottomRightRadius: 0,
    },
    corners: { ...node.corners, bottomLeft: 0, bottomRight: 0 },
  };
}

export function withoutTopEdge<Node extends FlowText | FlowView>(node: Node): Node {
  return {
    ...node,
    style: {
      ...node.style,
      marginTop: 0,
      paddingTop: 0,
      borderTopWidth: 0,
      borderTopLeftRadius: 0,
      borderTopRightRadius: 0,
    },
    corners: { ...node.corners, topLeft: 0, topRight: 0 },
  };
}
