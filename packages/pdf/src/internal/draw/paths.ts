// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/render/src/operations/clipNode.ts,
//   packages/render/src/primitives/renderBorders.ts
// - pdfkit: lib/mixins/vector.js

import type { Box, Point, Radii } from '../layout/box.ts';
import type { Canvas } from './canvas.ts';

const kappa = 4 * ((Math.sqrt(2) - 1) / 3);

export const controlInset = 1 - kappa;

export interface RoundedCorner {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

export const outerCurve = {
  topLeft: (ctx: Canvas, { x, y, radius }: RoundedCorner) => {
    const inset = radius * controlInset;
    ctx.bezierCurveTo(x, y + inset, x + inset, y, x + radius, y);
  },
  topRight: (ctx: Canvas, { x, y, radius }: RoundedCorner) => {
    const inset = radius * controlInset;
    ctx.bezierCurveTo(x - inset, y, x, y + inset, x, y + radius);
  },
  bottomRight: (ctx: Canvas, { x, y, radius }: RoundedCorner) => {
    const inset = radius * controlInset;
    ctx.bezierCurveTo(x, y - inset, x - inset, y, x - radius, y);
  },
  bottomLeft: (ctx: Canvas, { x, y, radius }: RoundedCorner) => {
    const inset = radius * controlInset;
    ctx.bezierCurveTo(x + inset, y, x, y - inset, x, y - radius);
  },
};

export function clipToBox(ctx: Canvas, { top, left, width, height }: Box, radii: Radii) {
  const right = left + width;
  const bottom = top + height;
  ctx.moveTo(left + radii.topRight, top);
  ctx.lineTo(right - radii.topRight, top);
  outerCurve.topRight(ctx, { x: right, y: top, radius: radii.topRight });
  ctx.lineTo(right, bottom - radii.bottomRight);
  outerCurve.bottomRight(ctx, { x: right, y: bottom, radius: radii.bottomRight });
  ctx.lineTo(left + radii.bottomLeft, bottom);
  outerCurve.bottomLeft(ctx, { x: left, y: bottom, radius: radii.bottomLeft });
  ctx.lineTo(left, top + radii.topLeft);
  outerCurve.topLeft(ctx, { x: left, y: top, radius: radii.topLeft });
  ctx.closePath();
  ctx.clip();
}

export function traceCircle(ctx: Canvas, { left: centerX, top: centerY }: Point, radius: number) {
  const left = centerX - radius;
  const top = centerY - radius;
  const right = left + radius * 2;
  const bottom = top + radius * 2;
  const control = radius * kappa;
  ctx.moveTo(left, centerY);
  ctx.bezierCurveTo(left, centerY - control, centerX - control, top, centerX, top);
  ctx.bezierCurveTo(centerX + control, top, right, centerY - control, right, centerY);
  ctx.bezierCurveTo(right, centerY + control, centerX + control, bottom, centerX, bottom);
  ctx.bezierCurveTo(centerX - control, bottom, left, centerY + control, left, centerY);
  ctx.closePath();
}
