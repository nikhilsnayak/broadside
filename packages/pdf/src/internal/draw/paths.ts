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
import type { Canvas } from './canvas.ts';

export const kappa = 4 * ((Math.sqrt(2) - 1) / 3);

export function clipToBox(ctx: Canvas, { top, left, width, height }: Box, r: Radii) {
  const ctr = r.topRight * (1 - kappa);
  const cbr = r.bottomRight * (1 - kappa);
  const cbl = r.bottomLeft * (1 - kappa);
  const ctl = r.topLeft * (1 - kappa);
  ctx.moveTo(left + r.topRight, top);
  ctx.lineTo(left + width - r.topRight, top);
  ctx.bezierCurveTo(
    left + width - ctr,
    top,
    left + width,
    top + ctr,
    left + width,
    top + r.topRight,
  );
  ctx.lineTo(left + width, top + height - r.bottomRight);
  ctx.bezierCurveTo(
    left + width,
    top + height - cbr,
    left + width - cbr,
    top + height,
    left + width - r.bottomRight,
    top + height,
  );
  ctx.lineTo(left + r.bottomLeft, top + height);
  ctx.bezierCurveTo(
    left + cbl,
    top + height,
    left,
    top + height - cbl,
    left,
    top + height - r.bottomLeft,
  );
  ctx.lineTo(left, top + r.topLeft);
  ctx.bezierCurveTo(left, top + ctl, left + ctl, top, left + r.topLeft, top);
  ctx.closePath();
  ctx.clip();
}

export function traceCircle(ctx: Canvas, cx: number, cy: number, r: number) {
  const x = cx - r;
  const y = cy - r;
  const o = r * kappa;
  const xe = x + r * 2;
  const ye = y + r * 2;
  ctx.moveTo(x, cy);
  ctx.bezierCurveTo(x, cy - o, cx - o, y, cx, y);
  ctx.bezierCurveTo(cx + o, y, xe, cy - o, xe, cy);
  ctx.bezierCurveTo(xe, cy + o, cx + o, ye, cx, ye);
  ctx.bezierCurveTo(cx - o, ye, x, cy + o, x, cy);
  ctx.closePath();
}
