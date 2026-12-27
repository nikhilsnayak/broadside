// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/render/src/operations/setDestination.ts,
//   packages/render/src/primitives/renderBackground.ts,
//   packages/render/src/primitives/renderNode.ts, packages/render/src/primitives/renderPage.ts

import type { Page } from '../file/documentModel.ts';
import type { Laid, LaidPage } from '../layout/laid.ts';
import { applyTransforms } from './applyTransforms.ts';
import { type Canvas, makeCanvas, makeSharedResources } from './canvas.ts';
import { drawBorders } from './drawBorders.ts';
import { drawDebug } from './drawDebug.ts';
import { drawImage } from './drawImage.ts';
import { drawLink } from './drawLink.ts';
import { drawText } from './drawText.ts';
import { clipToBox } from './paths.ts';

function drawBackgroundColor(ctx: Canvas, { style, box, radii }: Laid) {
  const color = style.backgroundColor;
  if (color === undefined) {
    return;
  }
  ctx.save();
  clipToBox(ctx, box, radii);
  ctx.fillOpacity(Math.min(color.opacity, style.opacity ?? 1));
  ctx.fillColor(color);
  ctx.rect({ x: box.left, y: box.top, width: box.width, height: box.height });
  ctx.fill();
  ctx.restore();
}

function zIndexOf({ style }: Laid) {
  return style.zIndex ?? 0;
}

function drawChildren(ctx: Canvas, { box }: Laid, children: ReadonlyArray<Laid>) {
  ctx.save();
  ctx.translate(box.left, box.top);
  for (const child of children.toSorted((a, b) => zIndexOf(a) - zIndexOf(b))) {
    drawNode(ctx, child);
  }
  ctx.restore();
}

function drawContent(ctx: Canvas, laid: Laid) {
  switch (laid._tag) {
    case 'Text':
      drawText(ctx, laid);
      break;
    case 'Image':
      drawImage(ctx, laid, laid.image);
      drawChildren(ctx, laid, []);
      break;
    case 'View':
      if (laid.background !== undefined) {
        drawImage(ctx, laid, laid.background);
      }
      drawChildren(ctx, laid, laid.children);
      break;
  }
}

function drawNode(ctx: Canvas, laid: Laid) {
  const { style, meta, box, origin, radii } = laid;
  ctx.save();
  if (style.overflow === 'hidden') {
    clipToBox(ctx, box, radii);
  }
  applyTransforms(ctx, style.transform ?? [], origin);
  drawBackgroundColor(ctx, laid);
  drawBorders(ctx, laid);
  drawLink(ctx, laid);
  drawContent(ctx, laid);
  if (meta.id !== undefined) {
    ctx.destination(meta.id, box.left, box.top);
  }
  if (meta.debug) {
    drawDebug(ctx, laid);
  }
  ctx.restore();
}

export function drawPages(pages: ReadonlyArray<LaidPage>): ReadonlyArray<Page> {
  const shared = makeSharedResources();
  return pages.map((page) => {
    const { width, height } = page.box;
    const ctx = makeCanvas(shared, height);
    drawNode(ctx, page);
    return {
      size: [width, height],
      userUnit: page.dpi / 72,
      content: ctx.content,
      objects: ctx.objects,
      destinations: ctx.destinations,
    };
  });
}
