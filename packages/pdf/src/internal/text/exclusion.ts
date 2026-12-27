// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/steps/resolveFloats.ts,
//   packages/textkit/src/layout/generateLineRects.ts, packages/textkit/src/rect/partition.ts,
//   packages/textkit/src/shape/bandInterval.ts, packages/textkit/src/shape/maxY.ts

import type { Rect } from './attributedString.ts';

interface Point {
  readonly x: number;
  readonly y: number;
}

interface Ellipse {
  readonly type: 'ellipse';
  readonly cx: number;
  readonly cy: number;
  readonly rx: number;
  readonly ry: number;
}

export type Exclusion = (
  | ({ readonly type: 'rect' } & Rect)
  | Ellipse
  | { readonly type: 'polygon'; readonly points: ReadonlyArray<Point> }
) & { readonly extend?: 'left' | 'right' | undefined };

export function translate(shape: Exclusion, dx: number, dy: number): Exclusion {
  switch (shape.type) {
    case 'ellipse':
      return { ...shape, cx: shape.cx + dx, cy: shape.cy + dy };
    case 'polygon':
      return {
        ...shape,
        points: shape.points.map((point) => ({ x: point.x + dx, y: point.y + dy })),
      };
    case 'rect':
      return { ...shape, x: shape.x + dx, y: shape.y + dy };
  }
}

interface Interval {
  readonly x0: number;
  readonly x1: number;
}

function ellipseInterval({ cx, cy, rx, ry }: Ellipse, y0: number, y1: number): Interval | null {
  if (y1 <= cy - ry || y0 >= cy + ry) {
    return null;
  }
  const y = Math.min(Math.max(cy, y0), y1);
  const t = ry === 0 ? 0 : (y - cy) / ry;
  const halfWidth = rx * Math.sqrt(1 - t * t);
  return { x0: cx - halfWidth, x1: cx + halfWidth };
}

function polygonInterval(points: ReadonlyArray<Point>, y0: number, y1: number): Interval | null {
  const xs: Array<number> = [];
  for (const [index, a] of points.entries()) {
    const b = points[(index + 1) % points.length] ?? a;
    if (a.y >= y0 && a.y <= y1) {
      xs.push(a.x);
    }
    for (const y of [y0, y1]) {
      if ((a.y < y && b.y > y) || (a.y > y && b.y < y)) {
        xs.push(a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x));
      }
    }
  }
  return xs.length === 0 ? null : { x0: Math.min(...xs), x1: Math.max(...xs) };
}

function rectInterval({ x, y, width, height }: Rect, y0: number, y1: number): Interval | null {
  return y1 <= y || y0 >= y + height ? null : { x0: x, x1: x + width };
}

function bandInterval(shape: Exclusion, y0: number, y1: number): Interval | null {
  switch (shape.type) {
    case 'ellipse':
      return ellipseInterval(shape, y0, y1);
    case 'polygon':
      return polygonInterval(shape.points, y0, y1);
    case 'rect':
      return rectInterval(shape, y0, y1);
  }
}

function maxY(shape: Exclusion) {
  switch (shape.type) {
    case 'ellipse':
      return shape.cy + shape.ry;
    case 'polygon':
      return Math.max(-Infinity, ...shape.points.map(({ y }) => y));
    case 'rect':
      return shape.y + shape.height;
  }
}

function excludeInterval(span: Rect, x0: number, x1: number): ReadonlyArray<Rect> {
  const end = span.x + span.width;
  if (x1 <= span.x || x0 >= end) {
    return [span];
  }
  return [
    { ...span, width: x0 - span.x },
    { ...span, x: x1, width: end - x1 },
  ].filter(({ width }) => width > 0);
}

function freeSpans(band: Rect, exclusions: ReadonlyArray<Exclusion>): ReadonlyArray<Rect> {
  let spans: ReadonlyArray<Rect> = [band];
  for (const shape of exclusions) {
    const interval = bandInterval(shape, band.y, band.y + band.height);
    if (interval !== null && !(interval.x1 - interval.x0 <= 0)) {
      const x0 = shape.extend === 'left' ? -Infinity : interval.x0;
      const x1 = shape.extend === 'right' ? Infinity : interval.x1;
      spans = spans.flatMap((span) => excludeInterval(span, x0, x1));
    }
  }
  return spans;
}

function nextEdge(y: number, exclusions: ReadonlyArray<Exclusion>) {
  return Math.min(...exclusions.map(maxY).filter((bottom) => bottom > y));
}

function isBesideSlope({ y, height }: Rect, exclusions: ReadonlyArray<Exclusion>) {
  return exclusions.some(
    (shape) => shape.type !== 'rect' && bandInterval(shape, y, y + height) !== null,
  );
}

export type LineRects = readonly [...Array<Rect>, Rect];

export function lineRects(
  area: Rect,
  exclusions: ReadonlyArray<Exclusion>,
  {
    height,
    minWidth,
    maxLines,
  }: { readonly height: number; readonly minWidth: number; readonly maxLines: number },
): LineRects {
  if (exclusions.length === 0 || !(height > 0)) {
    return [area];
  }
  const rects: Array<Rect> = [];
  const bottom = Math.max(...exclusions.map(maxY));
  let rest = area;
  while (rest.y < bottom && rects.length <= maxLines) {
    const spans = freeSpans({ ...rest, height }, exclusions).filter(
      ({ width }) => width >= minWidth,
    );
    rects.push(...spans);
    const nextLine = rest.y + height;
    const edge = nextEdge(rest.y, exclusions);
    const skipped = isBesideSlope({ ...rest, height }, exclusions)
      ? Math.min(edge, nextLine)
      : edge;
    const nextY = spans.length === 0 ? skipped : nextLine;
    rest = { ...rest, y: nextY, height: rest.height - (nextY - rest.y) };
  }
  return [...rects, rest];
}
