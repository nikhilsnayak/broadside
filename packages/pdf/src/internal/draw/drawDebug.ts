// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/render/src/primitives/renderDebug.ts
// - pdfkit: lib/mixins/text.js

import type { HitSlop } from '../../Pdf.ts';
import type { Box } from '../layout/box.ts';
import type { Laid } from '../layout/laid.ts';
import { black, type Color, parseColor } from '../style/color.ts';
import type { Rect } from '../text/attributedString.ts';
import type { Canvas } from './canvas.ts';
import { drawGlyphs } from './drawGlyphs.ts';
import { resolveHitSlop } from './drawLink.ts';
import { traceCircle } from './paths.ts';

interface Shade {
  readonly color: Color;
  readonly opacity: number;
}

const contentShade: Shade = { color: parseColor('#a1c6e7'), opacity: 0.5 };
const paddingShade: Shade = { color: parseColor('#c4deb9'), opacity: 0.5 };
const marginShade: Shade = { color: parseColor('#f8cca1'), opacity: 0.5 };
const hitSlopShade: Shade = { color: parseColor('#d8b4fe'), opacity: 0.35 };
const originColor = parseColor('red');

function shadeRects(ctx: Canvas, { color, opacity }: Shade, rects: ReadonlyArray<Rect>) {
  ctx.fillColor(color);
  ctx.opacity(opacity);
  for (const rect of rects) {
    ctx.rect(rect);
    ctx.fill();
  }
}

function contentRect(box: Box): Rect {
  const { paddingTop, paddingRight, paddingBottom, paddingLeft } = box;
  const { borderTopWidth, borderRightWidth, borderBottomWidth, borderLeftWidth } = box;
  return {
    x: box.left + paddingLeft + borderLeftWidth,
    y: box.top + paddingTop + borderTopWidth,
    width: box.width - paddingLeft - paddingRight - borderRightWidth - borderLeftWidth,
    height: box.height - paddingTop - paddingBottom - borderTopWidth - borderBottomWidth,
  };
}

function paddingRects(box: Box): ReadonlyArray<Rect> {
  const { left, top, paddingTop, paddingRight, paddingBottom, paddingLeft } = box;
  const { borderTopWidth, borderRightWidth, borderBottomWidth, borderLeftWidth } = box;
  const contentX = left + paddingLeft + borderLeftWidth;
  const contentWidth = box.width - paddingRight - paddingLeft - borderLeftWidth - borderRightWidth;
  const innerY = top + borderTopWidth;
  const innerHeight = box.height - borderTopWidth - borderBottomWidth;
  return [
    { x: contentX, y: innerY, width: contentWidth, height: paddingTop },
    { x: left + borderLeftWidth, y: innerY, width: paddingLeft, height: innerHeight },
    {
      x: left + box.width - paddingRight - borderRightWidth,
      y: innerY,
      width: paddingRight,
      height: innerHeight,
    },
    {
      x: contentX,
      y: top + box.height - paddingBottom - borderBottomWidth,
      width: contentWidth,
      height: paddingBottom,
    },
  ];
}

function marginRects(box: Box): ReadonlyArray<Rect> {
  const { left, top, width, height, marginTop, marginRight, marginBottom, marginLeft } = box;
  const outerY = top - marginTop;
  const outerHeight = height + marginTop + marginBottom;
  return [
    { x: left, y: outerY, width, height: marginTop },
    { x: left - marginLeft, y: outerY, width: marginLeft, height: outerHeight },
    { x: left + width, y: outerY, width: marginRight, height: outerHeight },
    { x: left, y: top + height, width, height: marginBottom },
  ];
}

function hitSlopRects({ left, top, width, height }: Box, hitSlop: HitSlop | undefined) {
  const slop = resolveHitSlop(hitSlop);
  const outerX = left - slop.left;
  const outerWidth = width + slop.left + slop.right;
  const rects: Array<Rect> = [];
  if (slop.top) {
    rects.push({ x: outerX, y: top - slop.top, width: outerWidth, height: slop.top });
  }
  if (slop.bottom) {
    rects.push({ x: outerX, y: top + height, width: outerWidth, height: slop.bottom });
  }
  if (slop.left) {
    rects.push({ x: outerX, y: top, width: slop.left, height });
  }
  if (slop.right) {
    rects.push({ x: left + width, y: top, width: slop.right, height });
  }
  return rects;
}

function drawSizeLabel(ctx: Canvas, box: Box) {
  const { width, height, marginTop, marginRight, marginBottom, marginLeft } = box;
  const outerWidth = Math.round(width + marginLeft + marginRight);
  const outerHeight = Math.round(height + marginTop + marginBottom);
  const top = Math.max(box.top - marginTop - 4, 1);
  const size = 6;
  const font = ctx.currentFont();
  const { glyphs, positions } = font.layout(`${outerWidth} x ${outerHeight}`);
  const scale = 1000 / font.unitsPerEm;
  ctx.opacity(1);
  ctx.fillColor(black);
  drawGlyphs(ctx, {
    font,
    size,
    glyphs,
    placements: positions.map(({ xAdvance, xOffset, yOffset }, index) => ({
      xAdvance: xAdvance * scale,
      advanceWidth: (glyphs[index]?.advanceWidth ?? 0) * scale,
      xOffset: xOffset * scale,
      yOffset: yOffset * scale,
    })),
    start: {
      x: box.left - marginLeft,
      y: ctx.pageHeight - top - (font.ascender / 1000) * size,
    },
  });
}

function drawTransformOrigin(ctx: Canvas, { origin }: Laid) {
  traceCircle(ctx, origin, 3);
  ctx.fillColor(originColor);
  ctx.fill();
  traceCircle(ctx, origin, 5);
  ctx.strokeColor(originColor);
  ctx.stroke();
}

export function drawDebug(ctx: Canvas, laid: Laid) {
  const { box, meta } = laid;
  ctx.save();
  shadeRects(ctx, contentShade, [contentRect(box)]);
  shadeRects(ctx, paddingShade, paddingRects(box));
  shadeRects(ctx, marginShade, marginRects(box));
  const slopRects = hitSlopRects(box, meta.link?.hitSlop);
  if (slopRects.length > 0) {
    shadeRects(ctx, hitSlopShade, slopRects);
  }
  drawSizeLabel(ctx, box);
  drawTransformOrigin(ctx, laid);
  ctx.restore();
}
