// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/render/src/operations/drawImage.ts,
//   packages/render/src/primitives/renderImage.ts,
//   packages/render/src/primitives/renderImageBackground.ts
// - pdfkit: lib/mixins/images.js

import type { ImageName } from '../file/documentModel.ts';
import type { Orientation } from '../image/exif.ts';
import type { LoadedImage } from '../image/loadedImage.ts';
import { type Box, contentArea } from '../layout/box.ts';
import type { LaidImage, LaidView } from '../layout/laid.ts';
import type { Rect } from '../text/attributedString.ts';
import type { Canvas } from './canvas.ts';
import { type Matrix, rotationAbout } from './matrix.ts';
import { objectFit } from './objectFit.ts';
import { clipToBox } from './paths.ts';

interface ImagePlacement {
  readonly matrix: Matrix;
  readonly degrees: 0 | 90 | 180 | -90;
}

function placementOf(orientation: Orientation, { x, y, width, height }: Rect): ImagePlacement {
  switch (orientation) {
    case 1:
      return { matrix: [width, 0, 0, -height, x, y + height], degrees: 0 };
    case 2:
      return { matrix: [-width, 0, 0, -height, x + width, y + height], degrees: 0 };
    case 3:
      return { matrix: [width, 0, 0, -height, x - width, y], degrees: 180 };
    case 4:
      return { matrix: [width, 0, 0, height, x, y], degrees: 0 };
    case 5:
      return { matrix: [height, 0, 0, width, x, y - width], degrees: 90 };
    case 6:
      return { matrix: [height, 0, 0, -width, x, y], degrees: 90 };
    case 7:
      return { matrix: [-height, 0, 0, -width, x + height, y], degrees: 90 };
    case 8:
      return { matrix: [height, 0, 0, -width, x - height, y + width], degrees: -90 };
  }
}

export function placeImage(
  ctx: Canvas,
  image: { readonly name: ImageName; readonly orientation: Orientation },
  rect: Rect,
) {
  const { matrix, degrees } = placementOf(image.orientation, rect);
  ctx.save();
  if (degrees !== 0) {
    ctx.transform(rotationAbout(rect.x, rect.y, degrees));
  }
  ctx.transform(matrix);
  ctx.useImage(image.name);
  ctx.restore();
}

function paddedArea({ width, height, paddingTop, paddingRight, paddingBottom, paddingLeft }: Box) {
  return {
    left: paddingLeft,
    top: paddingTop,
    width: width - paddingLeft - paddingRight,
    height: height - paddingTop - paddingBottom,
  };
}

export function drawImage(
  ctx: Canvas,
  { _tag, style, box, radii }: LaidView | LaidImage,
  image: LoadedImage,
) {
  const area = _tag === 'Image' ? contentArea(box) : paddedArea(box);
  const fit = objectFit(style.objectFit, {
    container: area,
    image,
    position: { x: style.objectPositionX, y: style.objectPositionY },
  });
  ctx.save();
  clipToBox(ctx, box, radii);
  if (fit.width !== 0 && fit.height !== 0) {
    const name = ctx.embedImage(image.write);
    ctx.fillOpacity(style.opacity ?? 1);
    placeImage(
      ctx,
      { name, orientation: image.orientation },
      {
        x: box.left + area.left + fit.x,
        y: box.top + area.top + fit.y,
        width: fit.width,
        height: fit.height,
      },
    );
  }
  ctx.restore();
}
