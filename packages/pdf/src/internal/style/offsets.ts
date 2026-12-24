// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/stylesheet/src/resolve/positioning.ts,
//   packages/stylesheet/src/resolve/transform.ts, packages/stylesheet/src/utils/offsetKeyword.ts

import type { MutableStyle } from './resolvedStyle.ts';
import { toPoints, type Container } from './units.ts';

export function offset(container: Container, value: string | number) {
  switch (value) {
    case 'top':
    case 'left':
      return '0%';
    case 'right':
    case 'bottom':
      return '100%';
    case 'center':
      return '50%';
    default:
      return toPoints(container, value);
  }
}

function isVertical(keyword: string) {
  return keyword === 'top' || keyword === 'bottom';
}

export function objectPosition(container: Container, value: string | number): MutableStyle {
  const [first = '', second] = `${value}`.split(' ');
  const [x, y] =
    second === undefined && isVertical(first) ? ['center', first] : [first, second ?? 'center'];
  return { objectPositionX: offset(container, x), objectPositionY: offset(container, y) };
}

export function transformOrigin(container: Container, value: string | number): MutableStyle {
  const [first = '', second = 'center'] = `${value}`.split(' ');
  const [x, y] = isVertical(first) ? [second, first] : [first, second];
  return { transformOriginX: offset(container, x), transformOriginY: offset(container, y) };
}
