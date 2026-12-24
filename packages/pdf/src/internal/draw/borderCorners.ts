// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/render/src/primitives/renderBorders.ts

import type { Box, Radii } from '../layout/box.ts';
import type { Canvas } from './canvas.ts';
import { controlInset, type RoundedCorner } from './paths.ts';

export interface PathPoint {
  readonly x: number;
  readonly y: number;
}

interface BorderCorner extends RoundedCorner {
  readonly innerX: number;
  readonly innerY: number;
  readonly innerRadiusX: number;
  readonly innerRadiusY: number;
  readonly reachX: number;
  readonly reachY: number;
  readonly miter: PathPoint;
}

export type BorderCorners = Readonly<Record<keyof Radii, BorderCorner>>;

function cornerExtents(radius: number, verticalWidth: number, horizontalWidth: number) {
  return {
    radius,
    innerRadiusX: Math.max(radius - verticalWidth, 0),
    innerRadiusY: Math.max(radius - horizontalWidth, 0),
    reachX: Math.max(radius, verticalWidth),
    reachY: Math.max(radius, horizontalWidth),
  };
}

export function borderCorners(box: Box, radii: Radii): BorderCorners {
  const { left, top, width, height } = box;
  const right = left + width;
  const bottom = top + height;
  const innerLeft = left + box.borderLeftWidth;
  const innerTop = top + box.borderTopWidth;
  const innerRight = right - box.borderRightWidth;
  const innerBottom = bottom - box.borderBottomWidth;

  const middle = left + width / 2;
  const miterDepth = (horizontalWidth: number, verticalWidth: number) =>
    (horizontalWidth / verticalWidth) * (width / 2);
  const topMiter = (verticalWidth: number) => ({
    x: middle,
    y: top + miterDepth(box.borderTopWidth, verticalWidth),
  });
  const bottomMiter = (verticalWidth: number) => ({
    x: middle,
    y: top - miterDepth(box.borderBottomWidth, verticalWidth) + height,
  });

  return {
    topLeft: {
      x: left,
      y: top,
      innerX: innerLeft,
      innerY: innerTop,
      miter: topMiter(box.borderLeftWidth),
      ...cornerExtents(radii.topLeft, box.borderLeftWidth, box.borderTopWidth),
    },
    topRight: {
      x: right,
      y: top,
      innerX: innerRight,
      innerY: innerTop,
      miter: topMiter(box.borderRightWidth),
      ...cornerExtents(radii.topRight, box.borderRightWidth, box.borderTopWidth),
    },
    bottomRight: {
      x: right,
      y: bottom,
      innerX: innerRight,
      innerY: innerBottom,
      miter: bottomMiter(box.borderRightWidth),
      ...cornerExtents(radii.bottomRight, box.borderRightWidth, box.borderBottomWidth),
    },
    bottomLeft: {
      x: left,
      y: bottom,
      innerX: innerLeft,
      innerY: innerBottom,
      miter: bottomMiter(box.borderLeftWidth),
      ...cornerExtents(radii.bottomLeft, box.borderLeftWidth, box.borderBottomWidth),
    },
  };
}

export const innerCurve = {
  topLeft: (ctx: Canvas, corner: BorderCorner) => {
    const { y, innerX, innerY, innerRadiusX, innerRadiusY, reachY } = corner;
    ctx.bezierCurveTo(
      innerX + innerRadiusX * controlInset,
      innerY,
      innerX,
      innerY + innerRadiusY * controlInset,
      innerX,
      y + reachY,
    );
  },
  topRight: (ctx: Canvas, corner: BorderCorner, endX: number) => {
    const { innerX, innerY, innerRadiusX, innerRadiusY } = corner;
    ctx.bezierCurveTo(
      innerX,
      innerY + innerRadiusY * controlInset,
      innerX - innerRadiusX * controlInset,
      innerY,
      endX,
      innerY,
    );
  },
  bottomRight: (ctx: Canvas, corner: BorderCorner) => {
    const { y, innerX, innerY, innerRadiusX, innerRadiusY, reachY } = corner;
    ctx.bezierCurveTo(
      innerX - innerRadiusX * controlInset,
      innerY,
      innerX,
      innerY - innerRadiusY * controlInset,
      innerX,
      y - reachY,
    );
  },
  bottomLeft: (ctx: Canvas, corner: BorderCorner, endX: number) => {
    const { innerX, innerY, innerRadiusX, innerRadiusY } = corner;
    ctx.bezierCurveTo(
      innerX,
      innerY - innerRadiusY * controlInset,
      innerX + innerRadiusX * controlInset,
      innerY,
      endX,
      innerY,
    );
  },
};
