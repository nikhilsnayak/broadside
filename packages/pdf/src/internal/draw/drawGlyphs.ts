// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/render/src/operations/encodeGlyphs.ts,
//   packages/render/src/primitives/renderGlyphs.ts
// - pdfkit: lib/mixins/text.js

import { formatNumbers } from '../file/pdfSyntax.ts';
import type { Font, Glyph } from '../font/font.ts';
import type { Canvas } from './canvas.ts';

type ThousandthsOfSize = number;

interface GlyphPlacement {
  readonly xAdvance: ThousandthsOfSize;
  readonly advanceWidth: ThousandthsOfSize;
  readonly xOffset: ThousandthsOfSize;
  readonly yOffset: ThousandthsOfSize;
}

interface PlacedGlyphs {
  readonly font: Font;
  readonly size: number;
  readonly glyphs: ReadonlyArray<Glyph>;
  readonly placements: ReadonlyArray<GlyphPlacement>;
  readonly start: { readonly x: number; readonly y: number };
}

export function drawGlyphs(ctx: Canvas, { font, size, glyphs, placements, start }: PlacedGlyphs) {
  const { name, program } = ctx.useFont(font);
  const codes = glyphs.map(program.encode);
  const scale = size / 1000;
  const pending: Array<string> = [];
  let addedCount = 0;
  let isOffset = false;
  let { x } = start;
  const { y } = start;

  const moveTextTo = (textX: number, textY: number) => {
    ctx.write(`1 0 0 1 ${formatNumbers(textX, textY)} Tm`);
  };
  const addUpTo = (end: number) => {
    const last = placements[end - 1];
    if (addedCount < end && last !== undefined) {
      const kerning = last.xAdvance - last.advanceWidth;
      pending.push(`<${codes.slice(addedCount, end).join('')}> ${formatNumbers(-kerning)}`);
    }
    addedCount = end;
  };
  const showUpTo = (end: number) => {
    addUpTo(end);
    if (pending.length > 0) {
      ctx.write(`[${pending.join(' ')}] TJ`);
      pending.length = 0;
    }
  };

  ctx.save();
  ctx.transform([1, 0, 0, -1, 0, ctx.pageHeight]);
  ctx.write('BT');
  moveTextTo(x, y);
  ctx.write(`/${name} ${formatNumbers(size)} Tf`);
  for (const [index, { xAdvance, advanceWidth, xOffset, yOffset }] of placements.entries()) {
    if (xOffset || yOffset) {
      showUpTo(index);
      moveTextTo(x + xOffset * scale, y + yOffset * scale);
      showUpTo(index + 1);
      isOffset = true;
    } else {
      if (isOffset) {
        moveTextTo(x, y);
        isOffset = false;
      }
      if (xAdvance - advanceWidth !== 0) {
        addUpTo(index + 1);
      }
    }
    x += xAdvance * scale;
  }
  showUpTo(placements.length);
  ctx.write('ET');
  ctx.restore();
}
