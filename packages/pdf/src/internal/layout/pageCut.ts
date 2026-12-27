// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/node/splitNode.ts,
//   packages/layout/src/steps/resolvePagination.ts, packages/layout/src/text/splitText.ts

import { hasAutoHeight, type ResolvedStyle } from '../style/resolvedStyle.ts';
import { numberOrZero } from '../style/units.ts';
import {
  type Flow,
  type FlowText,
  type FlowView,
  isInFlow,
  isRowStyle,
  isWrapping,
} from './flow.ts';

const safetyThreshold = 0.001;

export function overruns(bottom: number, height: number) {
  return height + safetyThreshold < bottom;
}

export function hasOwnHeight(node: Pick<Flow, 'style'>) {
  const { minHeight, flexBasis } = node.style;
  return (
    !hasAutoHeight(node.style) || typeof minHeight === 'number' || typeof flexBasis === 'number'
  );
}

function without(length: number | string | undefined, height: number) {
  return typeof length === 'number' ? Math.max(0, length - height) : undefined;
}

export function withRatioFixed({ style, box }: Flow): ResolvedStyle {
  return style.aspectRatio === undefined
    ? style
    : { ...style, aspectRatio: undefined, width: box.width, height: box.height };
}

export function aboveCut<Node extends FlowText | FlowView>(
  node: Node,
  height: number | undefined,
): Node {
  return {
    ...node,
    pinned: node.pinned && { ...node.pinned, height: undefined },
    style: {
      ...withRatioFixed(node),
      height,
      paddingTop:
        height === undefined
          ? node.style.paddingTop
          : Math.min(node.box.paddingTop, Math.max(0, height - node.box.borderTopWidth)),
      minHeight: undefined,
      maxHeight: undefined,
      flexBasis: undefined,
      marginBottom: 0,
      paddingBottom: 0,
      borderBottomWidth: 0,
    },
    box: { ...node.box, marginBottom: 0, paddingBottom: 0 },
    corners: { ...node.corners, bottomLeft: 0, bottomRight: 0 },
  };
}

export function belowCut<Node extends FlowText | FlowView>(node: Node, height: number): Node {
  const { box } = node;
  const style = withRatioFixed(node);
  return {
    ...node,
    style: {
      ...style,
      height:
        hasAutoHeight(node.style) && node.style.aspectRatio === undefined
          ? undefined
          : Math.max(0, box.height - height),
      minHeight: without(style.minHeight, height),
      maxHeight: without(style.maxHeight, height),
      flexBasis: without(style.flexBasis, height),
      marginTop: 0,
      paddingTop: 0,
      borderTopWidth: 0,
    },
    box: {
      ...box,
      top: box.top + height,
      height: Math.max(0, box.height - height),
      marginTop: 0,
      paddingTop: 0,
    },
    corners: { ...node.corners, topLeft: 0, topRight: 0 },
  };
}

export function heightsRepeatedAfter(
  nodes: ReadonlyArray<Flow>,
  parent: ResolvedStyle,
  fullPageHeight: number,
) {
  if (isRowStyle(parent) || isWrapping(parent)) {
    return nodes.map(() => 0);
  }
  const gap = numberOrZero(parent.rowGap);
  let height = 0;
  const isReversed = parent.flexDirection === 'column-reverse';
  const upwards = isReversed ? nodes : nodes.toReversed();
  const heights = upwards.map((node) => {
    const after = height;
    if (node.placement._tag === 'Fixed' && isInFlow(node)) {
      const { box } = node;
      height += box.marginTop + box.height + box.marginBottom + gap;
    }
    return after > 0 && after < fullPageHeight ? after : 0;
  });
  return isReversed ? heights : heights.toReversed();
}
