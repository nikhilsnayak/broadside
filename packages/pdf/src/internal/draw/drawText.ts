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

import type { Font, Glyph } from '../font/font.ts';
import type { LaidText } from '../layout/laid.ts';
import { black, type Color } from '../style/color.ts';
import type { Rect, DecorationLine, TextLine } from '../text/attributedString.ts';
import { type Attachment, type MeasuredRun, objectReplacementCode } from '../text/run.ts';
import type { Canvas } from './canvas.ts';
import { placeImage } from './drawImage.ts';
import { drawGlyphs } from './glyphs.ts';

function drawAttachment(ctx: Canvas, { width, height, image: loaded }: Attachment) {
  ctx.translate(-width, -height);
  const ratio = loaded.width / loaded.height;
  const [w, h] = ratio > width / height ? [width, width / ratio] : [height * ratio, height];
  placeImage(ctx, ctx.embed(loaded.write), loaded.orientation, {
    x: width / 2 - w / 2,
    y: height - h,
    width: w,
    height: h,
  });
}

function drawAttachments(ctx: Canvas, target: MeasuredRun, font: Font): ReadonlyArray<Glyph> {
  const drawn = [...target.glyphs];
  ctx.save();
  const space = font.glyph(0x20);
  const replacement = font.glyph(objectReplacementCode);
  let advance = 0;
  for (const [index, glyph] of target.glyphs.entries()) {
    const position = target.positions[index];
    advance += position?.xAdvance || 0;
    if (glyph.id === replacement.id && target.attributes.attachment) {
      ctx.translate(advance, position?.yOffset || 0);
      drawAttachment(ctx, target.attributes.attachment);
      drawn[index] = space;
      advance = 0;
    }
  }
  ctx.restore();
  return drawn;
}

function drawRun(ctx: Canvas, target: MeasuredRun) {
  const font = target.attributes.font?.[0];
  if (font === undefined) {
    return;
  }
  const size = target.attributes.fontSize ?? 12;
  const color = target.attributes.color ?? black;
  ctx.fillColor(color);
  ctx.fillOpacity(target.attributes.opacity ?? color.opacity);
  const { link } = target.attributes;
  if (link) {
    ctx.link(0, -target.height - target.descent, target.xAdvance, target.height, link);
  }
  const drawn = drawAttachments(ctx, target, font);
  const scale = 1000 / size;
  drawGlyphs(
    ctx,
    font,
    size,
    drawn,
    target.positions.map((position, index) => ({
      xAdvance: position.xAdvance * scale,
      yAdvance: position.yAdvance * scale,
      xOffset: position.xOffset,
      yOffset: position.yOffset,
      advanceWidth: (drawn[index]?.advanceWidth ?? 0) * (1000 / font.unitsPerEm),
    })),
  );
  ctx.translate(target.xAdvance, 0);
}

function drawRunBackground(ctx: Canvas, rect: Rect, color: Color) {
  ctx.save();
  ctx.fillOpacity(color.opacity);
  ctx.rect(rect.x, rect.y, rect.width, rect.height);
  ctx.fillColor(color);
  ctx.fill();
  ctx.restore();
}

function drawDecoration(ctx: Canvas, line: DecorationLine) {
  const color = line.color ?? black;
  const { x, y, width, height } = line.rect;
  ctx.save();
  ctx.lineWidth(height);
  ctx.strokeOpacity(line.opacity ?? color.opacity);
  if (line.style.includes('dashed')) {
    ctx.dash(3 * height, 3 * height);
  } else if (line.style.includes('dotted')) {
    ctx.dash(height, height);
  }
  if (line.style.includes('wavy')) {
    const distance = Math.max(2, height);
    let step = 1.1 * distance;
    const count = Math.floor(width / (2 * step));
    step += (width - count * 2 * step) / count / 2;
    let at = x;
    ctx.moveTo(x, y);
    for (let index = 0; index < count; index += 1) {
      ctx.bezierCurveTo(at + step, y + distance, at + step, y - distance, at + 2 * step, y);
      at += 2 * step;
    }
  } else {
    ctx.moveTo(x, y);
    ctx.lineTo(x + width, y);
    if (line.style.includes('double')) {
      ctx.moveTo(x, y + height * 2);
      ctx.lineTo(x + width, y + height * 2);
    }
  }
  ctx.strokeColor(color);
  ctx.stroke();
  ctx.restore();
}

function drawLine(ctx: Canvas, target: TextLine) {
  const { box } = target;
  const { ascent } = target;
  ctx.save();
  ctx.translate(box.x, box.y + ascent);
  for (const [index, each] of target.runs.entries()) {
    const color = each.attributes.backgroundColor;
    if (color) {
      const overflowRight = index === target.runs.length - 1 ? target.overflowRight : 0;
      drawRunBackground(
        ctx,
        { x: 0, y: -ascent, height: box.height, width: each.xAdvance - overflowRight },
        color,
      );
    }
    drawRun(ctx, each);
  }
  ctx.restore();
  ctx.save();
  ctx.translate(box.x, box.y);
  for (const decoration of target.decorationLines) {
    drawDecoration(ctx, decoration);
  }
  ctx.restore();
}

export function drawText(ctx: Canvas, { box, lines, alignOffset }: LaidText) {
  const initialY = lines[0]?.box.y ?? 0;
  ctx.save();
  ctx.translate(
    box.left + (box.paddingLeft || 0) - alignOffset,
    box.top + (box.paddingTop || 0) - initialY,
  );
  for (const each of lines) {
    drawLine(ctx, each);
  }
  ctx.restore();
}
