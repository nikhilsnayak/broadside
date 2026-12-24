// Ported from react-pdf's stylesheet (packages/stylesheet/src: resolve, utils/units,
// utils/offsetKeyword, utils/castFloat) and its `parseFloat` and `matchPercent` helpers
// (packages/fns), MIT License, Copyright (c) 2017-present Diego Muracciole.

import type { MutableStyle } from './resolvedStyle.ts';
import { type Container, toPoints, toNumber } from './units.ts';

const boxUnits = new Set(['px', 'in', 'mm', 'cm', 'pt', '%', 'vw', 'vh', 'rem', '']);
const numberPrefix = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/iu;

function boxParts(value: string | number, auto: boolean, max: number) {
  const words = `${value}`.split(/\s+/u).filter((word) => word !== '');
  const valid =
    words.length <= max &&
    words.every((word) => {
      if (word === 'auto' && auto) {
        return true;
      }
      const prefix = numberPrefix.exec(word);
      return (
        !/["'(),/:]/u.test(word) && prefix !== null && boxUnits.has(word.slice(prefix[0].length))
      );
    });
  return valid ? words : undefined;
}

export function boxSides(
  container: Container,
  prefix: 'margin' | 'padding',
  value: string | number,
): MutableStyle {
  const parts = boxParts(value, prefix === 'margin', 4);
  if (parts === undefined) {
    return {};
  }
  const [first, second = first, third = first, fourth = second] = parts;
  return {
    [`${prefix}Top`]: toPoints(container, first),
    [`${prefix}Right`]: toPoints(container, second),
    [`${prefix}Bottom`]: toPoints(container, third),
    [`${prefix}Left`]: toPoints(container, fourth),
  };
}

export function axis(
  container: Container,
  prefix: 'margin' | 'padding',
  value: string | number,
  [start, end]: readonly [string, string],
): MutableStyle {
  const parts = boxParts(value, prefix === 'margin', 2);
  if (parts === undefined) {
    return {};
  }
  const [first, second = first] = parts;
  return {
    [`${prefix}${start}`]: toPoints(container, first),
    [`${prefix}${end}`]: toPoints(container, second),
  };
}

export function single(container: Container, key: string, value: string | number): MutableStyle {
  const parts = boxParts(value, key.startsWith('margin'), 1);
  return parts === undefined ? {} : { [key]: toPoints(container, parts[0]) };
}

const flexDefaults: Record<string, readonly [number, number, number | string]> = {
  auto: [1, 1, 'auto'],
  none: [0, 0, 'auto'],
  initial: [0, 1, 'auto'],
};

export function flex(container: Container, value: string | number): MutableStyle {
  const keyword = typeof value === 'string' ? flexDefaults[value] : undefined;
  const [grow, shrink, basis] = keyword ?? [1, 1, 0];
  const parts = keyword === undefined ? `${value}`.split(' ') : [];
  return {
    flexGrow: toNumber(parts[0] || grow),
    flexShrink: toNumber(parts[1] || shrink),
    flexBasis: toPoints(container, parts[2] || basis),
  };
}

export function gap(container: Container, value: string | number): MutableStyle {
  const [row, column = row] = `${value}`.split(' ');
  return { rowGap: toPoints(container, row), columnGap: toPoints(container, column) };
}
