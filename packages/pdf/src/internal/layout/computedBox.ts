// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/node/getBorderWidth.ts,
//   packages/layout/src/node/getDimension.ts, packages/layout/src/node/getMargin.ts,
//   packages/layout/src/node/getPadding.ts, packages/layout/src/node/getPosition.ts

import { Edge } from '#yoga';

import { numberOrZero } from '../style/units.ts';
import type { Box } from './box.ts';
import type { Built } from './built.ts';

export function spacing(
  { yogaNode, node: { style, previous } }: Pick<Built, 'yogaNode' | 'node'>,
  kind: 'padding' | 'margin',
  side: 'Top' | 'Right' | 'Bottom' | 'Left',
) {
  const key = `${kind}${side}` as const;
  const computed =
    kind === 'padding'
      ? yogaNode.getComputedPadding(Edge[side])
      : yogaNode.getComputedMargin(Edge[side]);
  return computed || previous?.box[key] || numberOrZero(style[key]);
}

export function boxOf(built: Built): Box {
  const { yogaNode } = built;
  return {
    paddingTop: spacing(built, 'padding', 'Top'),
    paddingRight: spacing(built, 'padding', 'Right'),
    paddingBottom: spacing(built, 'padding', 'Bottom'),
    paddingLeft: spacing(built, 'padding', 'Left'),
    marginTop: spacing(built, 'margin', 'Top'),
    marginRight: spacing(built, 'margin', 'Right'),
    marginBottom: spacing(built, 'margin', 'Bottom'),
    marginLeft: spacing(built, 'margin', 'Left'),
    borderTopWidth: yogaNode.getComputedBorder(Edge.Top),
    borderRightWidth: yogaNode.getComputedBorder(Edge.Right),
    borderBottomWidth: yogaNode.getComputedBorder(Edge.Bottom),
    borderLeftWidth: yogaNode.getComputedBorder(Edge.Left),
    top: yogaNode.getComputedTop() || 0,
    right: yogaNode.getComputedRight() || 0,
    bottom: yogaNode.getComputedBottom() || 0,
    left: yogaNode.getComputedLeft() || 0,
    width: yogaNode.getComputedWidth(),
    height: yogaNode.getComputedHeight(),
  };
}
