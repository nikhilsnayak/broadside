// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/render/src/operations/transform.ts
// - pdfkit: lib/mixins/vector.js

import type { Point } from '../layout/box.ts';
import type { Transform } from '../style/resolvedStyle.ts';
import type { Canvas } from './canvas.ts';
import { rotationAbout, toRadians } from './matrix.ts';

function applyTransform(ctx: Canvas, transform: Transform, { left: x, top: y }: Point) {
  switch (transform.operation) {
    case 'scale': {
      const [scaleX, scaleY] = transform.value;
      ctx.transform([scaleX, 0, 0, scaleY, x - scaleX * x, y - scaleY * y]);
      break;
    }
    case 'rotate': {
      const [degrees, shiftX, shiftY] = transform.value;
      ctx.translate(shiftX, shiftY);
      ctx.transform(rotationAbout(x, y, degrees));
      ctx.translate(-shiftX, -shiftY);
      break;
    }
    case 'translate':
      ctx.translate(...transform.value);
      break;
    case 'skew': {
      const [degreesX, degreesY] = transform.value;
      const tanX = Math.tan(toRadians(degreesX));
      const tanY = Math.tan(toRadians(degreesY));
      ctx.transform([1, tanY, tanX, 1, x - (x + tanX * y), y - (y + tanY * x)]);
      break;
    }
    case 'matrix':
      ctx.transform(transform.value);
      break;
  }
}

export function applyTransforms(ctx: Canvas, transforms: ReadonlyArray<Transform>, origin: Point) {
  for (const transform of transforms) {
    applyTransform(ctx, transform, origin);
  }
}
