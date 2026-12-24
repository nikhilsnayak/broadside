// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/render/src/primitives/renderBorders.ts

import type { Box } from '../layout/box.ts';
import type { Laid } from '../layout/laid.ts';
import { black } from '../style/color.ts';
import { borderCorners, type BorderCorners, innerCurve, type PathPoint } from './borderCorners.ts';
import type { Canvas } from './canvas.ts';
import { outerCurve } from './paths.ts';

function clipToPolygon(ctx: Canvas, [start, ...rest]: readonly [PathPoint, ...Array<PathPoint>]) {
  ctx.moveTo(start.x, start.y);
  for (const { x, y } of rest) {
    ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.clip();
}

function traceTop(ctx: Canvas, box: Box, corners: BorderCorners) {
  const { topLeft, topRight, bottomRight, bottomLeft } = corners;
  ctx.moveTo(topLeft.x + topLeft.radius, topLeft.y);
  ctx.lineTo(topRight.x - topRight.radius, topRight.y);
  outerCurve.topRight(ctx, topRight);
  ctx.lineTo(topRight.x, topRight.y + topRight.reachY);
  ctx.lineTo(topRight.innerX, topRight.y + topRight.reachY);
  innerCurve.topRight(ctx, topRight, topRight.innerX - topRight.innerRadiusX);
  ctx.lineTo(topLeft.x + topLeft.reachX, topLeft.innerY);
  innerCurve.topLeft(ctx, topLeft);
  ctx.lineTo(topLeft.x, topLeft.y + topLeft.reachY);
  ctx.lineTo(topLeft.x, topLeft.y + topLeft.radius);
  outerCurve.topLeft(ctx, topLeft);
  ctx.closePath();
  ctx.clip();

  if (box.borderRightWidth) {
    clipToPolygon(ctx, [topRight.miter, topRight, topLeft, bottomLeft]);
  }
  if (box.borderLeftWidth) {
    clipToPolygon(ctx, [topLeft.miter, topLeft, topRight, bottomRight]);
  }

  ctx.moveTo(topLeft.x, topLeft.y + topLeft.reachY);
  outerCurve.topLeft(ctx, topLeft);
  ctx.lineTo(topRight.x - topRight.radius, topRight.y);
  outerCurve.topRight(ctx, topRight);
}

function traceRight(ctx: Canvas, box: Box, corners: BorderCorners) {
  const { topLeft, topRight, bottomRight, bottomLeft } = corners;
  ctx.moveTo(topRight.x, topRight.y + topRight.radius);
  ctx.lineTo(bottomRight.x, bottomRight.y - bottomRight.radius);
  outerCurve.bottomRight(ctx, bottomRight);
  ctx.lineTo(bottomRight.x - bottomRight.reachX, bottomRight.y);
  ctx.lineTo(bottomRight.x - bottomRight.reachX, bottomRight.innerY);
  innerCurve.bottomRight(ctx, bottomRight);
  ctx.lineTo(topRight.innerX, topRight.y + topRight.reachY);
  innerCurve.topRight(ctx, topRight, topRight.x - topRight.reachX);
  ctx.lineTo(topRight.x - topRight.reachX, topRight.y);
  ctx.lineTo(topRight.x - topRight.radius, topRight.y);
  outerCurve.topRight(ctx, topRight);
  ctx.closePath();
  ctx.clip();

  if (box.borderTopWidth) {
    clipToPolygon(ctx, [topRight.miter, topRight, bottomRight, bottomLeft]);
  }
  if (box.borderBottomWidth) {
    clipToPolygon(ctx, [bottomRight.miter, bottomRight, topRight, topLeft]);
  }

  ctx.moveTo(topRight.x - topRight.radius, topRight.y);
  outerCurve.topRight(ctx, topRight);
  ctx.lineTo(bottomRight.x, bottomRight.y - bottomRight.radius);
  outerCurve.bottomRight(ctx, bottomRight);
}

function traceBottom(ctx: Canvas, box: Box, corners: BorderCorners) {
  const { topLeft, topRight, bottomRight, bottomLeft } = corners;
  ctx.moveTo(bottomRight.x - bottomRight.radius, bottomRight.y);
  ctx.lineTo(bottomLeft.x + bottomLeft.radius, bottomLeft.y);
  outerCurve.bottomLeft(ctx, bottomLeft);
  ctx.lineTo(bottomLeft.x, bottomLeft.y - bottomLeft.reachY);
  ctx.lineTo(bottomLeft.innerX, bottomLeft.y - bottomLeft.reachY);
  innerCurve.bottomLeft(ctx, bottomLeft, bottomLeft.innerX + bottomLeft.innerRadiusX);
  ctx.lineTo(bottomRight.x - bottomRight.reachX, bottomRight.innerY);
  innerCurve.bottomRight(ctx, bottomRight);
  ctx.lineTo(bottomRight.x, bottomRight.y - bottomRight.reachY);
  ctx.lineTo(bottomRight.x, bottomRight.y - bottomRight.radius);
  outerCurve.bottomRight(ctx, bottomRight);
  ctx.closePath();
  ctx.clip();

  if (box.borderRightWidth) {
    clipToPolygon(ctx, [bottomRight.miter, bottomRight, bottomLeft, topLeft]);
  }
  if (box.borderLeftWidth) {
    clipToPolygon(ctx, [bottomLeft.miter, bottomLeft, bottomRight, topRight]);
  }

  ctx.moveTo(bottomRight.x, bottomRight.y - bottomRight.radius);
  outerCurve.bottomRight(ctx, bottomRight);
  ctx.lineTo(bottomLeft.x + bottomLeft.radius, bottomLeft.y);
  outerCurve.bottomLeft(ctx, bottomLeft);
}

function traceLeft(ctx: Canvas, box: Box, corners: BorderCorners) {
  const { topLeft, topRight, bottomRight, bottomLeft } = corners;
  ctx.moveTo(bottomLeft.x, bottomLeft.y - bottomLeft.radius);
  ctx.lineTo(topLeft.x, topLeft.y + topLeft.radius);
  outerCurve.topLeft(ctx, topLeft);
  ctx.lineTo(topLeft.x + topLeft.reachX, topLeft.y);
  ctx.lineTo(topLeft.x + topLeft.reachX, topLeft.innerY);
  innerCurve.topLeft(ctx, topLeft);
  ctx.lineTo(bottomLeft.innerX, bottomLeft.y - bottomLeft.reachY);
  innerCurve.bottomLeft(ctx, bottomLeft, bottomLeft.x + bottomLeft.reachX);
  ctx.lineTo(bottomLeft.x + bottomLeft.reachX, bottomLeft.y);
  ctx.lineTo(bottomLeft.x + bottomLeft.radius, bottomLeft.y);
  outerCurve.bottomLeft(ctx, bottomLeft);
  ctx.closePath();
  ctx.clip();

  if (box.borderBottomWidth) {
    clipToPolygon(ctx, [bottomLeft.miter, bottomLeft, topLeft, topRight]);
  }
  if (box.borderTopWidth) {
    clipToPolygon(ctx, [topLeft.miter, topLeft, bottomLeft, bottomRight]);
  }

  ctx.moveTo(bottomLeft.x + bottomLeft.radius, bottomLeft.y);
  outerCurve.bottomLeft(ctx, bottomLeft);
  ctx.lineTo(topLeft.x, topLeft.y + topLeft.radius);
  outerCurve.topLeft(ctx, topLeft);
}

const sides = [
  { name: 'Top', trace: traceTop, neighbors: ['Left', 'Right'] },
  { name: 'Right', trace: traceRight, neighbors: ['Top', 'Bottom'] },
  { name: 'Bottom', trace: traceBottom, neighbors: ['Left', 'Right'] },
  { name: 'Left', trace: traceLeft, neighbors: ['Top', 'Bottom'] },
] as const;

type Side = (typeof sides)[number];

function strokeSide(ctx: Canvas, { style, box }: Laid, { name, neighbors }: Side) {
  const color = style[`border${name}Color`] ?? black;
  const lineStyle = style[`border${name}Style`];
  const width = box[`border${name}Width`];
  const [before, after] = neighbors;
  const widest = Math.max(width, box[`border${before}Width`], box[`border${after}Width`]);
  ctx.strokeOpacity(Math.min(color.opacity, style.opacity ?? 1));
  ctx.strokeColor(color);
  ctx.lineWidth(widest * 2);
  if (lineStyle === 'dashed') {
    ctx.dash(width * 2, width * 1.2);
  } else if (lineStyle === 'dotted') {
    ctx.dash(width, width * 1.2);
  }
  ctx.stroke();
  ctx.undash();
}

export function drawBorders(ctx: Canvas, laid: Laid) {
  const { box, radii } = laid;
  const visibleSides = sides.filter(({ name }) => box[`border${name}Width`]);
  if (visibleSides.length === 0) {
    return;
  }
  const corners = borderCorners(box, radii);
  ctx.save();
  for (const side of visibleSides) {
    ctx.save();
    side.trace(ctx, box, corners);
    strokeSide(ctx, laid, side);
    ctx.restore();
  }
  ctx.restore();
}
