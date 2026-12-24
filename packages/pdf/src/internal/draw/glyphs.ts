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

import type { Font, Glyph, Position } from '../font/font.ts';
import { type Canvas, points } from './canvas.ts';

export function drawGlyphs(
  ctx: Canvas,
  font: Font,
  size: number,
  drawn: ReadonlyArray<Glyph>,
  positions: ReadonlyArray<Position>,
  at: { readonly x: number; readonly y: number } = { x: 0, y: ctx.pageHeight },
) {
  const { name, program } = ctx.font(font);
  const encoded = drawn.map(program.encode);
  const scale = size / 1000;
  const commands: Array<string> = [];
  let { x } = at;
  const { y } = at;
  let last = 0;
  let hadOffset = false;
  ctx.save();
  ctx.transform(1, 0, 0, -1, 0, ctx.pageHeight);
  ctx.raw('BT');
  ctx.raw(`1 0 0 1 ${points(x, y)} Tm`);
  ctx.raw(`/${name} ${points(size)} Tf`);
  const segment = (current: number) => {
    const position = positions[current - 1];
    if (last < current && position !== undefined) {
      const advance = position.xAdvance - position.advanceWidth;
      commands.push(`<${encoded.slice(last, current).join('')}> ${points(-advance)}`);
    }
    last = current;
  };
  const flush = (at: number) => {
    segment(at);
    if (commands.length > 0) {
      ctx.raw(`[${commands.join(' ')}] TJ`);
      commands.length = 0;
    }
  };
  for (const [index, position] of positions.entries()) {
    if (position.xOffset || position.yOffset) {
      flush(index);
      ctx.raw(`1 0 0 1 ${points(x + position.xOffset * scale, y + position.yOffset * scale)} Tm`);
      flush(index + 1);
      hadOffset = true;
    } else {
      if (hadOffset) {
        ctx.raw(`1 0 0 1 ${points(x, y)} Tm`);
        hadOffset = false;
      }
      if (position.xAdvance - position.advanceWidth !== 0) {
        segment(index + 1);
      }
    }
    x += position.xAdvance * scale;
  }
  flush(positions.length);
  ctx.raw('ET');
  ctx.restore();
}
