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

import type { Laid } from '../layout/laid.ts';
import { parseColor, black } from '../style/color.ts';
import type { Canvas } from './canvas.ts';
import { drawGlyphs } from './glyphs.ts';
import { slopOf } from './link.ts';
import { traceCircle } from './paths.ts';

const debugColors = {
  content: parseColor('#a1c6e7'),
  padding: parseColor('#c4deb9'),
  margin: parseColor('#f8cca1'),
  slop: parseColor('#d8b4fe'),
  red: parseColor('red'),
};

function fillRects(ctx: Canvas, rects: ReadonlyArray<readonly [number, number, number, number]>) {
  for (const rect of rects) {
    ctx.rect(...rect);
    ctx.fill();
  }
}

function drawLabel(ctx: Canvas, value: string, x: number, top: number) {
  const font = ctx.currentFont();
  const size = 6;
  const { glyphs: shaped, positions } = font.layout(value);
  const dy = (font.ascender / 1000) * size;
  const scale = 1000 / font.unitsPerEm;
  drawGlyphs(
    ctx,
    font,
    size,
    shaped,
    positions.map((position) => ({
      xAdvance: position.xAdvance * scale,
      yAdvance: position.yAdvance * scale,
      xOffset: position.xOffset * scale,
      yOffset: position.yOffset * scale,
      advanceWidth: position.advanceWidth * scale,
    })),
    { x, y: ctx.pageHeight - top - dy },
  );
}

function drawDebugSlop(ctx: Canvas, { box, meta }: Laid) {
  const hitSlop = meta.link?.hitSlop;
  if (hitSlop === undefined) {
    return;
  }
  const slop = slopOf(hitSlop);
  if (!slop.top && !slop.bottom && !slop.left && !slop.right) {
    return;
  }
  const { left, top, width, height } = box;
  ctx.fillColor(debugColors.slop);
  ctx.opacity(0.35);
  fillRects(ctx, [
    ...(slop.top
      ? [[left - slop.left, top - slop.top, width + slop.left + slop.right, slop.top] as const]
      : []),
    ...(slop.bottom
      ? [[left - slop.left, top + height, width + slop.left + slop.right, slop.bottom] as const]
      : []),
    ...(slop.left ? [[left - slop.left, top, slop.left, height] as const] : []),
    ...(slop.right ? [[left + width, top, slop.right, height] as const] : []),
  ]);
}

export function drawDebug(ctx: Canvas, laid: Laid) {
  const { box, origin } = laid;
  const { left, top, width, height } = box;
  const { paddingTop, paddingRight, paddingBottom, paddingLeft } = box;
  const { borderTopWidth, borderRightWidth, borderBottomWidth, borderLeftWidth } = box;
  const { marginTop, marginRight, marginBottom, marginLeft } = box;
  const innerWidth = width - paddingRight - paddingLeft - borderLeftWidth - borderRightWidth;
  ctx.save();
  ctx.fillColor(debugColors.content);
  ctx.opacity(0.5);
  fillRects(ctx, [
    [
      left + paddingLeft + borderLeftWidth,
      top + paddingTop + borderTopWidth,
      width - paddingLeft - paddingRight - borderRightWidth - borderLeftWidth,
      height - paddingTop - paddingBottom - borderTopWidth - borderBottomWidth,
    ],
  ]);
  ctx.fillColor(debugColors.padding);
  ctx.opacity(0.5);
  fillRects(ctx, [
    [left + paddingLeft + borderLeftWidth, top + borderTopWidth, innerWidth, paddingTop],
    [
      left + borderLeftWidth,
      top + borderTopWidth,
      paddingLeft,
      height - borderTopWidth - borderBottomWidth,
    ],
    [
      left + width - paddingRight - borderRightWidth,
      top + borderTopWidth,
      paddingRight,
      height - borderTopWidth - borderBottomWidth,
    ],
    [
      left + paddingLeft + borderLeftWidth,
      top + height - paddingBottom - borderBottomWidth,
      innerWidth,
      paddingBottom,
    ],
  ]);
  ctx.fillColor(debugColors.margin);
  ctx.opacity(0.5);
  fillRects(ctx, [
    [left, top - marginTop, width, marginTop],
    [left - marginLeft, top - marginTop, marginLeft, height + marginTop + marginBottom],
    [left + width, top - marginTop, marginRight, height + marginTop + marginBottom],
    [left, top + height, width, marginBottom],
  ]);
  drawDebugSlop(ctx, laid);
  ctx.opacity(1);
  ctx.fillColor(black);
  drawLabel(
    ctx,
    `${Math.round(width + marginLeft + marginRight)} x ${Math.round(height + marginTop + marginBottom)}`,
    left - marginLeft,
    Math.max(top - marginTop - 4, 1),
  );
  traceCircle(ctx, origin.left, origin.top, 3);
  ctx.fillColor(debugColors.red);
  ctx.fill();
  traceCircle(ctx, origin.left, origin.top, 5);
  ctx.strokeColor(debugColors.red);
  ctx.stroke();
  ctx.restore();
}
