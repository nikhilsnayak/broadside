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

import type { Page } from '../file/documentModel.ts';
import { helvetica } from '../font/standardFont.ts';
import type { Point } from '../layout/box.ts';
import type { Laid, LaidPage } from '../layout/laid.ts';
import type { Transform } from '../style/resolvedStyle.ts';
import { drawBorders } from './borders.ts';
import { type Canvas, type Shared, namedFont, canvas } from './canvas.ts';
import { drawDebug } from './debug.ts';
import { drawImage } from './drawImage.ts';
import { drawText } from './drawText.ts';
import { drawLink } from './link.ts';
import { clipToBox } from './paths.ts';

function applyTransforms(
  ctx: Canvas,
  operations: ReadonlyArray<Transform>,
  { left: x, top: y }: Point,
) {
  for (const { operation, value } of operations) {
    switch (operation) {
      case 'scale': {
        const [sx, sy] = value;
        ctx.transform(sx, 0, 0, sy, x - sx * x, y - sy * y);
        break;
      }
      case 'rotate': {
        const [angle, cx, cy] = value;
        const rad = (angle * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        ctx.translate(cx, cy);
        ctx.transform(cos, sin, -sin, cos, x - (x * cos - y * sin), y - (x * sin + y * cos));
        ctx.translate(-cx, -cy);
        break;
      }
      case 'translate': {
        ctx.translate(...value);
        break;
      }
      case 'skew': {
        const tanx = Math.tan((value[0] * Math.PI) / 180);
        const tany = Math.tan((value[1] * Math.PI) / 180);
        ctx.transform(1, tany, tanx, 1, x - (x + tanx * y), y - (y + tany * x));
        break;
      }
      case 'matrix':
        ctx.transform(...value);
        break;
    }
  }
}

function drawBackground(ctx: Canvas, { style, box, radii }: Laid) {
  const color = style.backgroundColor;
  if (color === undefined) {
    return;
  }
  ctx.save();
  clipToBox(ctx, box, radii);
  ctx.fillOpacity(Math.min(color.opacity, style.opacity ?? 1));
  ctx.fillColor(color);
  ctx.rect(box.left, box.top, box.width, box.height);
  ctx.fill();
  ctx.restore();
}

function drawNode(ctx: Canvas, laid: Laid) {
  const { style, box, origin, radii } = laid;
  ctx.save();
  if (style.overflow === 'hidden') {
    clipToBox(ctx, box, radii);
  }
  applyTransforms(ctx, style.transform ?? [], origin);
  drawBackground(ctx, laid);
  drawBorders(ctx, laid);
  drawLink(ctx, laid);
  if (laid._tag === 'Text') {
    drawText(ctx, laid);
  } else {
    if (laid._tag === 'Image') {
      drawImage(ctx, laid, laid.image);
    } else if (laid.background !== undefined) {
      drawImage(ctx, laid, laid.background);
    }
    ctx.save();
    ctx.translate(box.left, box.top);
    for (const child of laid._tag === 'View' ? laid.children : []) {
      drawNode(ctx, child);
    }
    ctx.restore();
  }
  if (laid.meta.id !== undefined) {
    ctx.destination(laid.meta.id, box.left, box.top);
  }
  if (laid.meta.debug) {
    drawDebug(ctx, laid);
  }
  ctx.restore();
}

export function drawPages(pages: ReadonlyArray<LaidPage>): ReadonlyArray<Page> {
  const shared: Shared = {
    opacities: new Map(),
    fonts: new Map([[helvetica, namedFont(helvetica, 1)]]),
    images: new Map(),
    embedded: 0,
    current: helvetica,
  };
  return pages.map((page) => {
    const ctx = canvas(shared, page.box.height);
    drawNode(ctx, page);
    return {
      size: [page.box.width, page.box.height],
      userUnit: page.dpi / 72,
      content: ctx.content,
      objects: ctx.objects,
      destinations: ctx.destinations,
    };
  });
}
