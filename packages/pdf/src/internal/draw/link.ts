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

import type { HitSlop } from '../../Pdf.ts';
import type { Laid } from '../layout/laid.ts';
import type { Canvas } from './canvas.ts';

export function slopOf(hitSlop: HitSlop | undefined) {
  if (!hitSlop) {
    return { top: 0, bottom: 0, left: 0, right: 0 };
  }
  if (typeof hitSlop === 'number') {
    return { top: hitSlop, bottom: hitSlop, left: hitSlop, right: hitSlop };
  }
  return {
    top: hitSlop.top ?? 0,
    bottom: hitSlop.bottom ?? 0,
    left: hitSlop.left ?? 0,
    right: hitSlop.right ?? 0,
  };
}

export function drawLink(ctx: Canvas, { box, meta }: Laid) {
  const target = meta.link?.target;
  if (!target) {
    return;
  }
  const slop = slopOf(meta.link?.hitSlop);
  ctx.link(
    box.left - slop.left,
    box.top - slop.top,
    box.width + slop.left + slop.right,
    box.height + slop.top + slop.bottom,
    target,
  );
}
