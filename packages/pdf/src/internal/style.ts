// Ported from react-pdf's stylesheet (packages/stylesheet/src: resolve, utils/units) and its
// `parseFloat` and `matchPercent` helpers (packages/fns), MIT License, Copyright (c) 2017-present
// Diego Muracciole.

import type { Style } from '../Pdf.ts';

export interface Container {
  readonly width: number;
  readonly height: number;
  readonly dpi: number;
  readonly remBase: number;
}

const lengthKeys = [
  'top',
  'right',
  'bottom',
  'left',
  'width',
  'height',
  'minWidth',
  'minHeight',
  'maxWidth',
  'maxHeight',
  'marginTop',
  'marginRight',
  'marginBottom',
  'marginLeft',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'flexBasis',
  'rowGap',
  'columnGap',
] as const;

const numberKeys = ['zIndex', 'aspectRatio', 'flexGrow', 'flexShrink'] as const;

const keywordKeys = [
  'display',
  'position',
  'overflow',
  'flexDirection',
  'flexWrap',
  'alignContent',
  'alignItems',
  'alignSelf',
  'justifyContent',
] as const;

type LengthKey = (typeof lengthKeys)[number];
type NumberKey = (typeof numberKeys)[number];
type KeywordKey = (typeof keywordKeys)[number];

export type Resolved = { readonly [K in LengthKey]?: number | string | undefined } & {
  readonly [K in NumberKey]?: number | undefined;
} & {
  readonly [K in KeywordKey]?: Style[K];
};

type Mutable = { -readonly [K in keyof Resolved]: Resolved[K] };

const valuePattern = /^(-?\d*\.?\d+)(in|mm|cm|pt|vh|vw|px|rem)?$/;

export const toPoints = (
  container: Container,
  value: string | number | undefined,
): number | string | undefined => {
  if (typeof value !== 'string') {
    return value;
  }
  const match = valuePattern.exec(value);
  if (match === null) {
    return value;
  }
  const scalar = Number.parseFloat(match[1] ?? '');
  switch (match[2]) {
    case 'rem':
      return scalar * container.remBase;
    case 'in':
      return scalar * 72;
    case 'mm':
      return scalar * (72 / 25.4);
    case 'cm':
      return scalar * (72 / 2.54);
    case 'vh':
      return scalar * (container.height / 100);
    case 'vw':
      return scalar * (container.width / 100);
    case 'px':
      return Math.round(scalar * (72 / container.dpi));
    default:
      return scalar;
  }
};

const percentPattern = /(-?\d+\.?\d*)%/;

export const percent = (value: unknown): number | undefined => {
  const match = percentPattern.exec(`${String(value)}`);
  return match === null ? undefined : Number.parseFloat(match[1] ?? '');
};

const toNumber = (value: string | number) =>
  typeof value === 'string' ? Number.parseFloat(value) : value;

const boxUnits = new Set(['px', 'in', 'mm', 'cm', 'pt', '%', 'vw', 'vh', 'rem', '']);
const numberPrefix = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/i;

const boxParts = (value: string | number, auto: boolean, max: number) => {
  const words = `${value}`.split(/\s+/).filter((word) => word !== '');
  const valid =
    words.length <= max &&
    words.every((word) => {
      if (word === 'auto' && auto) {
        return true;
      }
      const prefix = numberPrefix.exec(word);
      return (
        !/["'(),/:]/.test(word) && prefix !== null && boxUnits.has(word.slice(prefix[0].length))
      );
    });
  return valid ? words : undefined;
};

const sides = (
  container: Container,
  prefix: 'margin' | 'padding',
  value: string | number,
): Mutable => {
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
};

const axis = (
  container: Container,
  prefix: 'margin' | 'padding',
  value: string | number,
  [start, end]: readonly [string, string],
): Mutable => {
  const parts = boxParts(value, prefix === 'margin', 2);
  if (parts === undefined) {
    return {};
  }
  const [first, second = first] = parts;
  return {
    [`${prefix}${start}`]: toPoints(container, first),
    [`${prefix}${end}`]: toPoints(container, second),
  };
};

const single = (container: Container, key: string, value: string | number): Mutable => {
  const parts = boxParts(value, key.startsWith('margin'), 1);
  return parts === undefined ? {} : { [key]: toPoints(container, parts[0]) };
};

const flexDefaults: Record<string, readonly [number, number, number | string]> = {
  auto: [1, 1, 'auto'],
  none: [0, 0, 'auto'],
  initial: [0, 1, 'auto'],
};

const flex = (container: Container, value: string | number): Mutable => {
  const keyword = typeof value === 'string' ? flexDefaults[value] : undefined;
  const [grow, shrink, basis] = keyword ?? [1, 1, 0];
  const parts = keyword === undefined ? `${value}`.split(' ') : [];
  return {
    flexGrow: toNumber(parts[0] || grow),
    flexShrink: toNumber(parts[1] || shrink),
    flexBasis: toPoints(container, parts[2] || basis),
  };
};

const gap = (container: Container, value: string | number): Mutable => {
  const [row, column = row] = `${value}`.split(' ');
  return { rowGap: toPoints(container, row), columnGap: toPoints(container, column) };
};

const lengths: ReadonlySet<string> = new Set(lengthKeys);
const numbers: ReadonlySet<string> = new Set(numberKeys);

const expand = (container: Container, key: string, value: string | number): Mutable => {
  switch (key) {
    case 'margin':
    case 'padding':
      return sides(container, key, value);
    case 'marginHorizontal':
      return axis(container, 'margin', value, ['Right', 'Left']);
    case 'paddingHorizontal':
      return axis(container, 'padding', value, ['Right', 'Left']);
    case 'marginVertical':
      return axis(container, 'margin', value, ['Top', 'Bottom']);
    case 'paddingVertical':
      return axis(container, 'padding', value, ['Top', 'Bottom']);
    case 'marginTop':
    case 'marginRight':
    case 'marginBottom':
    case 'marginLeft':
    case 'paddingTop':
    case 'paddingRight':
    case 'paddingBottom':
    case 'paddingLeft':
      return single(container, key, value);
    case 'flex':
      return flex(container, value);
    case 'gap':
      return gap(container, value);
    default:
      if (lengths.has(key)) {
        return { [key]: toPoints(container, value) };
      }
      if (numbers.has(key)) {
        return { [key]: toNumber(value) };
      }
      return { [key]: value };
  }
};

export const resolve = (container: Container, style: Style | undefined): Resolved => {
  const out: Mutable = {};
  for (const [key, value] of Object.entries(style ?? {})) {
    if (value !== undefined && value !== null) {
      Object.assign(out, expand(container, key, value as string | number));
    }
  }
  return out;
};
