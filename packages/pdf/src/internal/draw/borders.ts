// Ported from react-pdf's render (packages/render/src: primitives/renderNode,
// primitives/renderPage, primitives/renderBackground, primitives/renderBorders,
// primitives/renderText, primitives/renderGlyphs, operations/clipNode, operations/transform,
// operations/encodeGlyphs, operations/setLink, operations/setDestination, utils/resolveHitSlop,
// primitives/renderDebug), MIT License, Copyright (c) 2017-present
// Diego Muracciole, and pdfkit's vector, color, font and text operators
// annotations and image placement (lib/mixins/vector.js, lib/mixins/color.js,
// lib/mixins/fonts.js, lib/mixins/text.js, lib/mixins/annotations.js, lib/mixins/images.js,
// lib/document.js), MIT
// License, Copyright (c) 2014 Devon Govett.

import type { Box, Radii } from '../layout/box.ts';
import type { Laid } from '../layout/laid.ts';
import { type Color, black } from '../style/color.ts';
import type { Canvas } from './canvas.ts';
import { kappa } from './paths.ts';

const sides = ['Top', 'Right', 'Bottom', 'Left'] as const;
type Side = (typeof sides)[number];

interface Edge {
  readonly color: Color;
  readonly opacity: number;
  readonly width: number;
  readonly style: string;
}

type Edges = Readonly<Record<Side, Edge>>;

function strokeEdge(ctx: Canvas, edge: Edge, widths: ReadonlyArray<number>) {
  ctx.strokeOpacity(edge.opacity);
  ctx.strokeColor(edge.color);
  ctx.lineWidth(Math.max(...widths) * 2);
  if (edge.style === 'dashed') {
    ctx.dash(edge.width * 2, edge.width * 1.2);
  } else if (edge.style === 'dotted') {
    ctx.dash(edge.width, edge.width * 1.2);
  }
  ctx.stroke();
  ctx.undash();
}

function join(
  ctx: Canvas,
  start: readonly [number, number],
  corners: ReadonlyArray<readonly [number, number]>,
) {
  ctx.moveTo(...start);
  for (const corner of corners) {
    ctx.lineTo(...corner);
  }
  ctx.closePath();
  ctx.clip();
}

function borderTop(ctx: Canvas, { top, left, width, height }: Box, edges: Edges, r: Radii) {
  const [t, rw, lw] = [edges.Top.width, edges.Right.width, edges.Left.width];
  const { topRight: rtr, topLeft: rtl } = r;
  ctx.moveTo(left + rtl, top);
  ctx.lineTo(left + width - rtr, top);
  const c0 = rtr * (1 - kappa);
  ctx.bezierCurveTo(left + width - c0, top, left + width, top + c0, left + width, top + rtr);
  const topRightY = top + Math.max(t, rtr);
  ctx.lineTo(left + width, topRightY);
  ctx.lineTo(left + width - rw, topRightY);
  const innerTopRightX = Math.max(rtr - rw, 0);
  const c1 = innerTopRightX * (1 - kappa);
  const c2 = Math.max(rtr - t, 0) * (1 - kappa);
  ctx.bezierCurveTo(
    left + width - rw,
    top + t + c2,
    left + width - rw - c1,
    top + t,
    left + width - rw - innerTopRightX,
    top + t,
  );
  ctx.lineTo(left + Math.max(rtl, lw), top + t);
  const c3 = Math.max(rtl - lw, 0) * (1 - kappa);
  const c4 = Math.max(rtl - t, 0) * (1 - kappa);
  const topLeftY = top + Math.max(t, rtl);
  ctx.bezierCurveTo(left + lw + c3, top + t, left + lw, top + t + c4, left + lw, topLeftY);
  ctx.lineTo(left, topLeftY);
  ctx.lineTo(left, top + rtl);
  const c5 = rtl * (1 - kappa);
  ctx.bezierCurveTo(left, top + c5, left + c5, top, left + rtl, top);
  ctx.closePath();
  ctx.clip();
  if (rw) {
    join(
      ctx,
      [left + width / 2, (-t / rw) * (-width / 2) + top],
      [
        [left + width, top],
        [left, top],
        [left, top + height],
      ],
    );
  }
  if (lw) {
    join(
      ctx,
      [left + width / 2, (-t / lw) * (-width / 2) + top],
      [
        [left, top],
        [left + width, top],
        [left + width, top + height],
      ],
    );
  }
  const f0 = rtl * (1 - kappa);
  const f1 = rtr * (1 - kappa);
  ctx.moveTo(left, top + Math.max(rtl, t));
  ctx.bezierCurveTo(left, top + f0, left + f0, top, left + rtl, top);
  ctx.lineTo(left + width - rtr, top);
  ctx.bezierCurveTo(left + width - f1, top, left + width, top + f1, left + width, top + rtr);
  strokeEdge(ctx, edges.Top, [rw, t, lw]);
}

function borderRight(ctx: Canvas, { top, left, width, height }: Box, edges: Edges, r: Radii) {
  const [t, rw, b] = [edges.Top.width, edges.Right.width, edges.Bottom.width];
  const { topRight: rtr, bottomRight: rbr } = r;
  ctx.moveTo(left + width, top + rtr);
  ctx.lineTo(left + width, top + height - rbr);
  const c0 = rbr * (1 - kappa);
  ctx.bezierCurveTo(
    left + width,
    top + height - c0,
    left + width - c0,
    top + height,
    left + width - rbr,
    top + height,
  );
  const bottomX = left + width - Math.max(rw, rbr);
  ctx.lineTo(bottomX, top + height);
  ctx.lineTo(bottomX, top + height - b);
  const c1 = Math.max(rbr - rw, 0) * (1 - kappa);
  const c2 = Math.max(rbr - b, 0) * (1 - kappa);
  ctx.bezierCurveTo(
    left + width - rw - c1,
    top + height - b,
    left + width - rw,
    top + height - b - c2,
    left + width - rw,
    top + height - Math.max(rbr, b),
  );
  ctx.lineTo(left + width - rw, top + Math.max(rtr, t));
  const c3 = Math.max(rtr - rw, 0) * (1 - kappa);
  const c4 = Math.max(rtr - t, 0) * (1 - kappa);
  const topX = left + width - Math.max(rtr, rw);
  ctx.bezierCurveTo(
    left + width - rw,
    top + t + c4,
    left + width - rw - c3,
    top + t,
    topX,
    top + t,
  );
  ctx.lineTo(topX, top);
  ctx.lineTo(left + width - rtr, top);
  const c5 = rtr * (1 - kappa);
  ctx.bezierCurveTo(left + width - c5, top, left + width, top + c5, left + width, top + rtr);
  ctx.closePath();
  ctx.clip();
  if (t) {
    join(
      ctx,
      [left + width / 2, (-t / rw) * (-width / 2) + top],
      [
        [left + width, top],
        [left + width, top + height],
        [left, top + height],
      ],
    );
  }
  if (b) {
    join(
      ctx,
      [left + width / 2, (b / rw) * (-width / 2) + top + height],
      [
        [left + width, top + height],
        [left + width, top],
        [left, top],
      ],
    );
  }
  const f0 = rbr * (1 - kappa);
  const f1 = rtr * (1 - kappa);
  ctx.moveTo(left + width - rtr, top);
  ctx.bezierCurveTo(left + width - f1, top, left + width, top + f1, left + width, top + rtr);
  ctx.lineTo(left + width, top + height - rbr);
  ctx.bezierCurveTo(
    left + width,
    top + height - f0,
    left + width - f0,
    top + height,
    left + width - rbr,
    top + height,
  );
  strokeEdge(ctx, edges.Right, [rw, t, b]);
}

function borderBottom(ctx: Canvas, { top, left, width, height }: Box, edges: Edges, r: Radii) {
  const [b, rw, lw] = [edges.Bottom.width, edges.Right.width, edges.Left.width];
  const { bottomLeft: rbl, bottomRight: rbr } = r;
  ctx.moveTo(left + width - rbr, top + height);
  ctx.lineTo(left + rbl, top + height);
  const c0 = rbl * (1 - kappa);
  ctx.bezierCurveTo(left + c0, top + height, left, top + height - c0, left, top + height - rbl);
  const bottomLeftY = top + height - Math.max(b, rbl);
  ctx.lineTo(left, bottomLeftY);
  ctx.lineTo(left + lw, bottomLeftY);
  const innerBottomLeftX = Math.max(rbl - lw, 0);
  const c1 = innerBottomLeftX * (1 - kappa);
  const c2 = Math.max(rbl - b, 0) * (1 - kappa);
  ctx.bezierCurveTo(
    left + lw,
    top + height - b - c2,
    left + lw + c1,
    top + height - b,
    left + lw + innerBottomLeftX,
    top + height - b,
  );
  ctx.lineTo(left + width - Math.max(rbr, rw), top + height - b);
  const c3 = Math.max(rbr - rw, 0) * (1 - kappa);
  const c4 = Math.max(rbr - b, 0) * (1 - kappa);
  const bottomRightY = top + height - Math.max(b, rbr);
  ctx.bezierCurveTo(
    left + width - rw - c3,
    top + height - b,
    left + width - rw,
    top + height - b - c4,
    left + width - rw,
    bottomRightY,
  );
  ctx.lineTo(left + width, bottomRightY);
  ctx.lineTo(left + width, top + height - rbr);
  const c5 = rbr * (1 - kappa);
  ctx.bezierCurveTo(
    left + width,
    top + height - c5,
    left + width - c5,
    top + height,
    left + width - rbr,
    top + height,
  );
  ctx.closePath();
  ctx.clip();
  if (rw) {
    join(
      ctx,
      [left + width / 2, (b / rw) * (-width / 2) + top + height],
      [
        [left + width, top + height],
        [left, top + height],
        [left, top],
      ],
    );
  }
  if (lw) {
    join(
      ctx,
      [left + width / 2, (-b / lw) * (width / 2) + top + height],
      [
        [left, top + height],
        [left + width, top + height],
        [left + width, top],
      ],
    );
  }
  const f0 = rbl * (1 - kappa);
  const f1 = rbr * (1 - kappa);
  ctx.moveTo(left + width, top + height - rbr);
  ctx.bezierCurveTo(
    left + width,
    top + height - f1,
    left + width - f1,
    top + height,
    left + width - rbr,
    top + height,
  );
  ctx.lineTo(left + rbl, top + height);
  ctx.bezierCurveTo(left + f0, top + height, left, top + height - f0, left, top + height - rbl);
  strokeEdge(ctx, edges.Bottom, [b, rw, lw]);
}

function borderLeft(ctx: Canvas, { top, left, width, height }: Box, edges: Edges, r: Radii) {
  const [t, lw, b] = [edges.Top.width, edges.Left.width, edges.Bottom.width];
  const { bottomLeft: rbl, topLeft: rtl } = r;
  ctx.moveTo(left, top + height - rbl);
  ctx.lineTo(left, top + rtl);
  const c0 = rtl * (1 - kappa);
  ctx.bezierCurveTo(left, top + c0, left + c0, top, left + rtl, top);
  const topLeftX = left + Math.max(lw, rtl);
  ctx.lineTo(topLeftX, top);
  ctx.lineTo(topLeftX, top + t);
  const c1 = Math.max(rtl - lw, 0) * (1 - kappa);
  const c2 = Math.max(rtl - t, 0) * (1 - kappa);
  ctx.bezierCurveTo(
    left + lw + c1,
    top + t,
    left + lw,
    top + t + c2,
    left + lw,
    top + Math.max(rtl, t),
  );
  ctx.lineTo(left + lw, top + height - Math.max(rbl, b));
  const c3 = Math.max(rbl - lw, 0) * (1 - kappa);
  const c4 = Math.max(rbl - b, 0) * (1 - kappa);
  const bottomLeftX = left + Math.max(rbl, lw);
  ctx.bezierCurveTo(
    left + lw,
    top + height - b - c4,
    left + lw + c3,
    top + height - b,
    bottomLeftX,
    top + height - b,
  );
  ctx.lineTo(bottomLeftX, top + height);
  ctx.lineTo(left + rbl, top + height);
  const c5 = rbl * (1 - kappa);
  ctx.bezierCurveTo(left + c5, top + height, left, top + height - c5, left, top + height - rbl);
  ctx.closePath();
  ctx.clip();
  if (b) {
    join(
      ctx,
      [left + width / 2, (-b / lw) * (width / 2) + top + height],
      [
        [left, top + height],
        [left, top],
        [left + width, top],
      ],
    );
  }
  if (t) {
    join(
      ctx,
      [left + width / 2, (-t / lw) * (-width / 2) + top],
      [
        [left, top],
        [left, top + height],
        [left + width, top + height],
      ],
    );
  }
  const f0 = rbl * (1 - kappa);
  const f1 = rtl * (1 - kappa);
  ctx.moveTo(left + rbl, top + height);
  ctx.bezierCurveTo(left + f0, top + height, left, top + height - f0, left, top + height - rbl);
  ctx.lineTo(left, top + rtl);
  ctx.bezierCurveTo(left, top + f1, left + f1, top, left + rtl, top);
  strokeEdge(ctx, edges.Left, [lw, t, b]);
}

const borderSides = { Top: borderTop, Right: borderRight, Bottom: borderBottom, Left: borderLeft };

export function drawBorders(ctx: Canvas, { style, box, radii }: Laid) {
  const widths: Readonly<Record<Side, number>> = {
    Top: box.borderTopWidth,
    Right: box.borderRightWidth,
    Bottom: box.borderBottomWidth,
    Left: box.borderLeftWidth,
  };
  if (!sides.some((side) => widths[side])) {
    return;
  }
  const opacity = style.opacity ?? 1;
  const edge = (side: Side): Edge => {
    const color = style[`border${side}Color`] ?? black;
    return {
      color,
      opacity: Math.min(color.opacity, opacity),
      width: widths[side],
      style: style[`border${side}Style`] ?? 'solid',
    };
  };
  const edges: Edges = {
    Top: edge('Top'),
    Right: edge('Right'),
    Bottom: edge('Bottom'),
    Left: edge('Left'),
  };
  ctx.save();
  for (const side of sides) {
    if (widths[side]) {
      ctx.save();
      borderSides[side](ctx, box, edges, radii);
      ctx.restore();
    }
  }
  ctx.restore();
}
