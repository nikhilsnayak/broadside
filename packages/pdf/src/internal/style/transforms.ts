// Ported from react-pdf's stylesheet (packages/stylesheet/src: resolve, utils/units,
// utils/offsetKeyword, utils/castFloat) and its `parseFloat` and `matchPercent` helpers
// (packages/fns), MIT License, Copyright (c) 2017-present Diego Muracciole.

import type { Transform, MutableStyle } from './resolvedStyle.ts';
import { type Container, toPoints } from './units.ts';

export function angle(value: string | undefined) {
  const match = /(-?\d*\.?\d*)(\w*)?/iu.exec(value ?? '');
  const degrees = Number.parseFloat(match?.[1] ?? '');
  return match?.[2] === 'rad' ? (degrees * 180) / Math.PI : degrees;
}

function transformOperation(name: string, values: ReadonlyArray<string>): Transform | undefined {
  const [first, second, third] = values;
  const float = (part: string | undefined) => Number.parseFloat(part ?? '');
  switch (name) {
    case 'scale':
      return {
        operation: 'scale',
        value: [float(first), second === undefined ? float(first) : float(second)],
      };
    case 'scaleX':
      return { operation: 'scale', value: [float(first), 1] };
    case 'scaleY':
      return { operation: 'scale', value: [1, float(first)] };
    case 'rotate':
      return {
        operation: 'rotate',
        value: [angle(first), second ? float(second) : 0, third ? float(third) : 0],
      };
    case 'translate':
      return {
        operation: 'translate',
        value: [float(first), second === undefined ? 0 : float(second)],
      };
    case 'translateX':
      return { operation: 'translate', value: [float(first), 0] };
    case 'translateY':
      return { operation: 'translate', value: [0, float(first)] };
    case 'skew':
      return {
        operation: 'skew',
        value: [angle(first), second === undefined ? 0 : angle(second)],
      };
    case 'skewX':
      return { operation: 'skew', value: [angle(first), 0] };
    case 'skewY':
      return { operation: 'skew', value: [0, angle(first)] };
    case 'matrix': {
      const [a, b, c, d, e, f] = values.map(float);
      const at = (value: number | undefined) => value ?? Number.NaN;
      return { operation: 'matrix', value: [at(a), at(b), at(c), at(d), at(e), at(f)] };
    }
    default:
      return undefined;
  }
}

export function transform(value: string): MutableStyle {
  const parts = value.trim().split(/\)[ ,]|\)/u);
  if (parts.length === 1) {
    return { transform: [] };
  }
  const operations = parts.flatMap((part) => {
    if (part === '') {
      return [];
    }
    const [name = '', raw = ''] = part.split('(');
    const values = raw.split(raw.includes(',') ? ',' : ' ').map((piece) => piece.trim());
    const operation = transformOperation(name.trim(), values);
    return operation === undefined ? [] : [operation];
  });
  return { transform: operations };
}

function offsetKeyword(value: number | string | undefined) {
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
      return value;
  }
}

function castFloat(value: number | string | undefined) {
  return typeof value === 'string' && /^-?(\d+\.?\d*|\d*\.\d+)$/u.test(value)
    ? Number.parseFloat(value)
    : value;
}

export function origin(container: Container, value: string | number | undefined) {
  const points = toPoints(container, value);
  return offsetKeyword(points) || castFloat(points);
}

export function objectOffset(container: Container, value: string | number | undefined) {
  return offsetKeyword(toPoints(container, value));
}

export function objectPosition(container: Container, value: string | number): MutableStyle {
  const parts = `${value}`.split(' ');
  const [x, y] =
    parts.length > 1
      ? [parts[0], parts[1]]
      : parts[0] === 'top' || parts[0] === 'bottom'
        ? ['center', parts[0]]
        : [parts[0], 'center'];
  return {
    objectPositionX: objectOffset(container, x),
    objectPositionY: objectOffset(container, y),
  };
}

export function transformOrigin(container: Container, value: string | number): MutableStyle {
  const parts = `${value}`.split(' ');
  const pair = parts.length === 1 ? [parts[0], 'center'] : [parts[0], parts[1]];
  const vertical = (part: string | undefined) => part === 'top' || part === 'bottom';
  const [x, y] = vertical(pair[0]) ? [pair[1], pair[0]] : pair;
  return { transformOriginX: origin(container, x), transformOriginY: origin(container, y) };
}
