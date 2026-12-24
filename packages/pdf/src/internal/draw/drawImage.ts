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

import type { ImageName } from '../file/documentModel.ts';
import type { Orientation } from '../image/exif.ts';
import type { LoadedImage } from '../image/loadedImage.ts';
import type { LaidView, LaidImage } from '../layout/laid.ts';
import type { Matrix, Canvas } from './canvas.ts';
import { objectFit } from './objectFit.ts';
import { clipToBox } from './paths.ts';

const placements: Readonly<
  Record<Orientation, (x: number, y: number, w: number, h: number) => readonly [Matrix, number]>
> = {
  1: (x, y, w, h) => [[w, 0, 0, -h, x, y + h], 0],
  2: (x, y, w, h) => [[-w, 0, 0, -h, x + w, y + h], 0],
  3: (x, y, w, h) => [[w, 0, 0, -h, x - w, y], 180],
  4: (x, y, w, h) => [[w, 0, 0, h, x, y], 0],
  5: (x, y, w, h) => [[h, 0, 0, w, x, y - w], 90],
  6: (x, y, w, h) => [[h, 0, 0, -w, x, y], 90],
  7: (x, y, w, h) => [[-h, 0, 0, -w, x + h, y], 90],
  8: (x, y, w, h) => [[h, 0, 0, -w, x - h, y + w], -90],
};

export function placeImage(
  ctx: Canvas,
  name: ImageName,
  orientation: Orientation,
  { x, y, width, height }: { x: number; y: number; width: number; height: number },
) {
  const [matrix, angle] = placements[orientation](x, y, width, height);
  ctx.save();
  if (angle !== 0) {
    const radians = (angle * Math.PI) / 180;
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    ctx.transform(cos, sin, -sin, cos, x - (x * cos - y * sin), y - (x * sin + y * cos));
  }
  ctx.transform(...matrix);
  ctx.useImage(name);
  ctx.restore();
}

export function drawImage(
  ctx: Canvas,
  { style, box, radii }: LaidView | LaidImage,
  loaded: LoadedImage,
) {
  const { paddingTop, paddingRight, paddingBottom, paddingLeft } = box;
  const width = box.width - paddingLeft - paddingRight;
  const height = box.height - paddingTop - paddingBottom;
  ctx.save();
  clipToBox(ctx, box, radii);
  const fit = objectFit(
    style.objectFit,
    width,
    height,
    loaded.width,
    loaded.height,
    style.objectPositionX,
    style.objectPositionY,
  );
  if (fit.width !== 0 && fit.height !== 0) {
    const name = ctx.embed(loaded.write);
    ctx.fillOpacity(style.opacity ?? 1);
    placeImage(ctx, name, loaded.orientation, {
      x: box.left + paddingLeft + fit.xOffset,
      y: box.top + paddingTop + fit.yOffset,
      width: fit.width,
      height: fit.height,
    });
  }
  ctx.restore();
}
