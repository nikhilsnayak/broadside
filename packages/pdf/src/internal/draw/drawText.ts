// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/render/src/primitives/renderGlyphs.ts,
//   packages/render/src/primitives/renderText.ts

import type { Font } from '../font/font.ts';
import type { LaidText } from '../layout/laid.ts';
import { black, type Color } from '../style/color.ts';
import type { DecorationLine, Rect, TextLine } from '../text/attributedString.ts';
import { type Attachment, type MeasuredRun, objectReplacementCode } from '../text/run.ts';
import type { Canvas } from './canvas.ts';
import { drawGlyphs } from './drawGlyphs.ts';
import { placeImage } from './drawImage.ts';

function drawAttachment(ctx: Canvas, { width, height, image }: Attachment) {
  ctx.translate(-width, -height);
  const ratio = image.width / image.height;
  const [fitWidth, fitHeight] =
    ratio > width / height ? [width, width / ratio] : [height * ratio, height];
  const name = ctx.embedImage(image.write);
  placeImage(
    ctx,
    { name, orientation: image.orientation },
    {
      x: width / 2 - fitWidth / 2,
      y: height - fitHeight,
      width: fitWidth,
      height: fitHeight,
    },
  );
}

function drawAttachments(ctx: Canvas, run: MeasuredRun, font: Font) {
  const { attachment } = run.attributes;
  if (!attachment) {
    return;
  }
  const placeholder = font.glyph(objectReplacementCode);
  let advance = 0;
  for (const [index, glyph] of run.glyphs.entries()) {
    const position = run.positions[index];
    advance += position?.xAdvance || 0;
    if (glyph.id === placeholder.id) {
      ctx.translate(advance, position?.yOffset || 0);
      drawAttachment(ctx, attachment);
      advance = 0;
    }
  }
}

function blankAttachments({ attributes, glyphs }: MeasuredRun, font: Font) {
  if (!attributes.attachment) {
    return glyphs;
  }
  const placeholder = font.glyph(objectReplacementCode);
  const space = font.glyph(0x20);
  return glyphs.map((glyph) => (glyph.id === placeholder.id ? space : glyph));
}

function drawRunGlyphs(ctx: Canvas, run: MeasuredRun, font: Font) {
  const size = run.attributes.fontSize ?? 12;
  const glyphs = blankAttachments(run, font);
  const advanceScale = 1000 / size;
  const glyphScale = 1000 / font.unitsPerEm;
  drawGlyphs(ctx, {
    font,
    size,
    glyphs,
    placements: run.positions.map(({ xAdvance, xOffset, yOffset }, index) => ({
      xAdvance: xAdvance * advanceScale,
      advanceWidth: (glyphs[index]?.advanceWidth ?? 0) * glyphScale,
      xOffset,
      yOffset,
    })),
    start: { x: 0, y: ctx.pageHeight },
  });
}

function drawRun(ctx: Canvas, run: MeasuredRun) {
  const { font: fonts, color = black, opacity, link } = run.attributes;
  const font = fonts?.[0];
  if (font === undefined) {
    return;
  }
  ctx.fillColor(color);
  ctx.fillOpacity(opacity ?? color.opacity);
  if (link) {
    const area = {
      x: 0,
      y: -run.height - run.descent,
      width: run.xAdvance,
      height: run.height,
    };
    ctx.link(area, link);
  }
  ctx.save();
  drawAttachments(ctx, run, font);
  ctx.restore();
  drawRunGlyphs(ctx, run, font);
  ctx.translate(run.xAdvance, 0);
}

function drawRunBackground(ctx: Canvas, rect: Rect, color: Color) {
  ctx.save();
  ctx.fillOpacity(color.opacity);
  ctx.rect(rect);
  ctx.fillColor(color);
  ctx.fill();
  ctx.restore();
}

function traceWave(ctx: Canvas, { x, y, width, height }: Rect) {
  const amplitude = Math.max(2, height);
  const idealStep = 1.1 * amplitude;
  const waveCount = Math.floor(width / (2 * idealStep));
  const step = idealStep + (width - waveCount * 2 * idealStep) / waveCount / 2;
  let waveX = x;
  ctx.moveTo(x, y);
  for (let wave = 0; wave < waveCount; wave += 1) {
    ctx.bezierCurveTo(
      waveX + step,
      y + amplitude,
      waveX + step,
      y - amplitude,
      waveX + 2 * step,
      y,
    );
    waveX += 2 * step;
  }
}

function traceDecoration(ctx: Canvas, { rect, style }: DecorationLine) {
  if (style.includes('wavy')) {
    traceWave(ctx, rect);
    return;
  }
  const { x, y, width, height } = rect;
  ctx.moveTo(x, y);
  ctx.lineTo(x + width, y);
  if (style.includes('double')) {
    ctx.moveTo(x, y + height * 2);
    ctx.lineTo(x + width, y + height * 2);
  }
}

function drawDecoration(ctx: Canvas, decoration: DecorationLine) {
  const { rect, style, opacity, color = black } = decoration;
  ctx.save();
  ctx.lineWidth(rect.height);
  ctx.strokeOpacity(opacity ?? color.opacity);
  if (style.includes('dashed')) {
    ctx.dash(3 * rect.height, 3 * rect.height);
  } else if (style.includes('dotted')) {
    ctx.dash(rect.height, rect.height);
  }
  traceDecoration(ctx, decoration);
  ctx.strokeColor(color);
  ctx.stroke();
  ctx.restore();
}

function drawRuns(ctx: Canvas, { box, ascent, runs, overflowRight }: TextLine) {
  ctx.save();
  ctx.translate(box.x, box.y + ascent);
  for (const [index, run] of runs.entries()) {
    const { backgroundColor } = run.attributes;
    if (backgroundColor) {
      const hidden = index === runs.length - 1 ? overflowRight : 0;
      const area = { x: 0, y: -ascent, width: run.xAdvance - hidden, height: box.height };
      drawRunBackground(ctx, area, backgroundColor);
    }
    drawRun(ctx, run);
  }
  ctx.restore();
}

function drawDecorations(ctx: Canvas, { box, decorationLines }: TextLine) {
  ctx.save();
  ctx.translate(box.x, box.y);
  for (const decoration of decorationLines) {
    drawDecoration(ctx, decoration);
  }
  ctx.restore();
}

export function drawText(ctx: Canvas, { box, lines, alignOffset }: LaidText) {
  const firstLineY = lines[0]?.box.y ?? 0;
  ctx.save();
  ctx.translate(
    box.left + (box.paddingLeft || 0) - alignOffset,
    box.top + (box.paddingTop || 0) - firstLineY,
  );
  for (const line of lines) {
    drawRuns(ctx, line);
    drawDecorations(ctx, line);
  }
  ctx.restore();
}
