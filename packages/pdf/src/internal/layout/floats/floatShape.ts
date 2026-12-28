// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/steps/resolveFloats.ts

import type { Scalar, ShapeOutside } from '../../style/resolvedStyle.ts';
import type { Exclusion } from '../../text/exclusion.ts';
import type { Box } from '../box.ts';

function lengthOf(value: Scalar, reference: number) {
  return typeof value === 'number' ? value : (Number.parseFloat(value) / 100) * reference;
}

function radiusOf(radius: Scalar, distancesToSides: ReadonlyArray<number>, reference: number) {
  switch (radius) {
    case 'closest-side':
      return Math.min(...distancesToSides);
    case 'farthest-side':
      return Math.max(...distancesToSides);
    default:
      return lengthOf(radius, reference);
  }
}

export function floatShape(shape: ShapeOutside, { width, height }: Box): Exclusion {
  switch (shape.type) {
    case 'circle': {
      const cx = lengthOf(shape.cx, width);
      const cy = lengthOf(shape.cy, height);
      const r = radiusOf(
        shape.r,
        [cx, cy, width - cx, height - cy],
        Math.hypot(width, height) / Math.SQRT2,
      );
      return { type: 'ellipse', cx, cy, rx: r, ry: r };
    }
    case 'ellipse': {
      const cx = lengthOf(shape.cx, width);
      const cy = lengthOf(shape.cy, height);
      return {
        type: 'ellipse',
        cx,
        cy,
        rx: radiusOf(shape.rx, [cx, width - cx], width),
        ry: radiusOf(shape.ry, [cy, height - cy], height),
      };
    }
    case 'polygon':
      return {
        type: 'polygon',
        points: shape.points.map(({ x, y }) => ({
          x: lengthOf(x, width),
          y: lengthOf(y, height),
        })),
      };
    case 'inset': {
      const top = lengthOf(shape.top, height);
      const right = lengthOf(shape.right, width);
      const bottom = lengthOf(shape.bottom, height);
      const left = lengthOf(shape.left, width);
      return {
        type: 'rect',
        x: left,
        y: top,
        width: width - left - right,
        height: height - top - bottom,
      };
    }
  }
}
