// Ported from react-pdf's stylesheet (packages/stylesheet/src: resolve, utils/units,
// utils/offsetKeyword, utils/castFloat) and its `parseFloat` and `matchPercent` helpers
// (packages/fns), MIT License, Copyright (c) 2017-present Diego Muracciole.

import type { Scalar, ShapeOutside } from './resolvedStyle.ts';
import { type Container, pointsOf } from './units.ts';

function tokens(value: string) {
  return value.trim().split(/\s+/u).filter(Boolean);
}

const horizontalShape: Readonly<Record<string, string>> = {
  left: '0%',
  center: '50%',
  right: '100%',
};
const verticalShape: Readonly<Record<string, string>> = {
  top: '0%',
  center: '50%',
  bottom: '100%',
};

function position(container: Container, at: string | undefined) {
  let [x = 'center', y = 'center'] = at === undefined ? [] : tokens(at);
  if (x === 'top' || x === 'bottom' || y === 'left' || y === 'right') {
    [x, y] = [y, x];
  }
  return {
    cx: horizontalShape[x] ?? pointsOf(container, x),
    cy: verticalShape[y] ?? pointsOf(container, y),
  };
}

function radius(container: Container, token: string): Scalar {
  return token === '' || token === 'closest-side'
    ? 'closest-side'
    : token === 'farthest-side'
      ? 'farthest-side'
      : pointsOf(container, token);
}

export function shapeOutside(container: Container, value: string): ShapeOutside | undefined {
  const match = /^([a-z-]+)\((.*)\)$/iu.exec(value.trim());
  const name = match?.[1];
  const args = match?.[2] ?? '';
  switch (name) {
    case 'circle': {
      const [size = '', at] = args.split(/\bat\b/u);
      return { type: 'circle', ...position(container, at), r: radius(container, size.trim()) };
    }
    case 'ellipse': {
      const [radii = '', at] = args.split(/\bat\b/u);
      const [rx = '', ry = ''] = tokens(radii);
      return {
        type: 'ellipse',
        ...position(container, at),
        rx: radius(container, rx),
        ry: radius(container, ry),
      };
    }
    case 'polygon': {
      const parts = args.split(',').map((part) => part.trim());
      if (parts[0] === 'nonzero' || parts[0] === 'evenodd') {
        parts.shift();
      }
      const points = parts.filter(Boolean).map((pair) => {
        const [x = '0', y = '0'] = tokens(pair);
        return { x: pointsOf(container, x), y: pointsOf(container, y) };
      });
      return points.length < 3 ? undefined : { type: 'polygon', points };
    }
    case 'inset': {
      const [top, right = top, bottom = top, left = right] = tokens(
        args.split(/\bround\b/u)[0] ?? '',
      );
      return top === undefined || right === undefined || bottom === undefined || left === undefined
        ? undefined
        : {
            type: 'inset',
            top: pointsOf(container, top),
            right: pointsOf(container, right),
            bottom: pointsOf(container, bottom),
            left: pointsOf(container, left),
          };
    }
    default:
      return undefined;
  }
}
