// Ported from react-pdf's textkit (packages/textkit/src: shape/bandInterval, shape/maxY,
// rect/partition, layout/generateLineRects), MIT License, Copyright (c) 2017-present Diego
// Muracciole.

import type { Rect } from './string.ts';

interface Point {
  readonly x: number;
  readonly y: number;
}

export type Exclusion = (
  | {
      readonly type: 'rect';
      readonly x: number;
      readonly y: number;
      readonly width: number;
      readonly height: number;
    }
  | {
      readonly type: 'ellipse';
      readonly cx: number;
      readonly cy: number;
      readonly rx: number;
      readonly ry: number;
    }
  | { readonly type: 'polygon'; readonly points: ReadonlyArray<Point> }
) & { readonly extend?: 'left' | 'right' | undefined };

export const translate = (shape: Exclusion, dx: number, dy: number): Exclusion => {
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
};

interface Interval {
  readonly x0: number;
  readonly x1: number;
}

const ellipseInterval = (
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  y0: number,
  y1: number,
): Interval | null => {
  if (y1 <= cy - ry || y0 >= cy + ry) {
    return null;
  }
  const y = Math.min(Math.max(cy, y0), y1);
  const t = ry === 0 ? 0 : (y - cy) / ry;
  const halfWidth = rx * Math.sqrt(1 - t * t);
  return { x0: cx - halfWidth, x1: cx + halfWidth };
};

const polygonInterval = (points: ReadonlyArray<Point>, y0: number, y1: number) => {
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
};

const bandInterval = (shape: Exclusion, y0: number, y1: number): Interval | null => {
  let interval: Interval | null;
  if (shape.type === 'ellipse') {
    interval = ellipseInterval(shape.cx, shape.cy, shape.rx, shape.ry, y0, y1);
  } else if (shape.type === 'polygon') {
    interval = polygonInterval(shape.points, y0, y1);
  } else {
    interval =
      y1 <= shape.y || y0 >= shape.y + shape.height
        ? null
        : { x0: shape.x, x1: shape.x + shape.width };
  }
  return interval === null || interval.x1 - interval.x0 <= 0 ? null : interval;
};

const maxY = (shape: Exclusion) => {
  if (shape.type === 'ellipse') {
    return shape.cy + shape.ry;
  }
  if (shape.type === 'polygon') {
    return Math.max(-Infinity, ...shape.points.map((point) => point.y));
  }
  return shape.y + shape.height;
};

const fragmentsOf = (rect: Rect, shapes: ReadonlyArray<Exclusion>) => {
  let fragments: ReadonlyArray<Rect> = [rect];
  for (const shape of shapes) {
    const interval = bandInterval(shape, rect.y, rect.y + rect.height);
    if (interval === null) {
      continue;
    }
    const x0 = shape.extend === 'left' ? -Infinity : interval.x0;
    const x1 = shape.extend === 'right' ? Infinity : interval.x1;
    fragments = fragments.flatMap((fragment) => {
      const start = fragment.x;
      const end = fragment.x + fragment.width;
      if (x1 <= start || x0 >= end) {
        return [fragment];
      }
      return [
        { ...fragment, width: x0 - start },
        { ...fragment, x: x1, width: end - x1 },
      ].filter((each) => each.width > 0);
    });
  }
  return fragments;
};

export const lineRects = (
  rect: Rect,
  exclusions: ReadonlyArray<Exclusion>,
  height: number,
): ReadonlyArray<Rect> => {
  if (exclusions.length === 0 || !(height > 0)) {
    return [rect];
  }
  const rects: Array<Rect> = [];
  const bottom = Math.max(...exclusions.map(maxY));
  let current = rect;
  while (current.y < bottom) {
    rects.push(...fragmentsOf({ ...current, height }, exclusions));
    current = { ...current, y: current.y + height, height: current.height - height };
  }
  return [...rects, current];
};
