// Ported from react-pdf's stylesheet (packages/stylesheet/src: resolve, utils/units,
// utils/offsetKeyword, utils/castFloat) and its `parseFloat` and `matchPercent` helpers
// (packages/fns), MIT License, Copyright (c) 2017-present Diego Muracciole.

import type { BorderStyle, Style } from '../Pdf.ts';
import { parseColor } from './color.ts';
import type { Color } from './color.ts';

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
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'borderTopLeftRadius',
  'borderTopRightRadius',
  'borderBottomRightRadius',
  'borderBottomLeftRadius',
  'fontSize',
  'textIndent',
] as const;

const numberKeys = [
  'zIndex',
  'aspectRatio',
  'flexGrow',
  'flexShrink',
  'opacity',
  'maxLines',
] as const;

const colorKeys = [
  'backgroundColor',
  'borderTopColor',
  'borderRightColor',
  'borderBottomColor',
  'borderLeftColor',
  'color',
  'textDecorationColor',
] as const;

const borderStyleKeys = [
  'borderTopStyle',
  'borderRightStyle',
  'borderBottomStyle',
  'borderLeftStyle',
] as const;

const keywordKeys = [
  'display',
  'position',
  'float',
  'clear',
  'overflow',
  'flexDirection',
  'flexWrap',
  'alignContent',
  'alignItems',
  'alignSelf',
  'justifyContent',
  'fontFamily',
  'fontStyle',
  'hyphens',
  'textAlign',
  'textDecorationStyle',
  'textOverflow',
  'textTransform',
  'verticalAlign',
  'objectFit',
] as const;

type LengthKey = (typeof lengthKeys)[number];
type NumberKey = (typeof numberKeys)[number];
type KeywordKey = (typeof keywordKeys)[number];
type ColorKey = (typeof colorKeys)[number];
type BorderStyleKey = (typeof borderStyleKeys)[number];

export type Transform =
  | { readonly operation: 'scale'; readonly value: readonly [x: number, y: number] }
  | { readonly operation: 'translate'; readonly value: readonly [x: number, y: number] }
  | { readonly operation: 'rotate'; readonly value: readonly [angle: number, x: number, y: number] }
  | { readonly operation: 'skew'; readonly value: readonly [x: number, y: number] }
  | {
      readonly operation: 'matrix';
      readonly value: readonly [number, number, number, number, number, number];
    };

export type Scalar = number | string;

export type ShapeOutside =
  | { readonly type: 'circle'; readonly cx: Scalar; readonly cy: Scalar; readonly r: Scalar }
  | {
      readonly type: 'ellipse';
      readonly cx: Scalar;
      readonly cy: Scalar;
      readonly rx: Scalar;
      readonly ry: Scalar;
    }
  | {
      readonly type: 'polygon';
      readonly points: ReadonlyArray<{ readonly x: Scalar; readonly y: Scalar }>;
    }
  | {
      readonly type: 'inset';
      readonly top: Scalar;
      readonly right: Scalar;
      readonly bottom: Scalar;
      readonly left: Scalar;
    };

export type Resolved = { readonly [K in LengthKey]?: number | string | undefined } & {
  readonly [K in NumberKey]?: number | undefined;
} & {
  readonly [K in KeywordKey]?: Style[K];
} & {
  readonly [K in ColorKey]?: Color | undefined;
} & {
  readonly [K in BorderStyleKey]?: BorderStyle | undefined;
} & {
  readonly transform?: ReadonlyArray<Transform> | undefined;
  readonly shapeOutside?: ShapeOutside | undefined;
  readonly transformOriginX?: number | string | undefined;
  readonly transformOriginY?: number | string | undefined;
  readonly objectPositionX?: number | string | undefined;
  readonly objectPositionY?: number | string | undefined;
  readonly fontWeight?: number | undefined;
  readonly textDecoration?: string | undefined;
  readonly lineHeight?: number | string | undefined;
  readonly letterSpacing?: number | string | undefined;
};

type Mutable = { -readonly [K in keyof Resolved]: Resolved[K] };

const valuePattern = /^(-?\d*\.?\d+)(in|mm|cm|pt|vh|vw|px|rem)?$/;

export const toPoints = (
  container: Container,
  value: string | number | undefined,
): number | string | undefined => (typeof value === 'string' ? pointsOf(container, value) : value);

const pointsOf = (container: Container, value: string): number | string => {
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

const boxSides = (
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

const sides = ['Top', 'Right', 'Bottom', 'Left'] as const;
const corners = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'] as const;

const color = (value: string) => {
  const text = value.trim();
  return text === '' ? undefined : parseColor(text);
};

const shorthandPattern =
  /^(?<width>-?\d+(?:\.\d+)?(?:in|mm|cm|pt|vw|vh|px|rem)?)\s+(?<style>\S+)\s+(?<color>.+)$/;

const border = (container: Container, key: string, value: string | number): Mutable => {
  const match = shorthandPattern.exec(`${value}`);
  if (match === null) {
    if (key.endsWith('Color')) {
      return each(sides, (side) => `border${side}Color`, color(`${value}`));
    }
    if (key.endsWith('Style')) {
      return each(sides, (side) => `border${side}Style`, value);
    }
    if (key.endsWith('Width')) {
      const width = toPoints(container, value);
      if (typeof width !== 'number') {
        throw new Error(`Invalid border width: ${width}`);
      }
      return each(sides, (side) => `border${side}Width`, width);
    }
    if (key.endsWith('Radius')) {
      const radius = toPoints(container, value);
      if (typeof radius !== 'number' && percent(radius) === undefined) {
        throw new Error(`Invalid border radius: ${radius}`);
      }
      return each(corners, (corner) => `border${corner}Radius`, radius);
    }
    return { [key]: value };
  }
  const { width = '', style = '', color: text = '' } = match.groups ?? {};
  const parsed = color(text);
  const points = toPoints(container, width);
  if (/(?:Top|Right|Bottom|Left)$/.test(key)) {
    return { [`${key}Color`]: parsed, [`${key}Style`]: style, [`${key}Width`]: points };
  }
  return Object.assign(
    {},
    ...sides.map((side) => ({
      [`border${side}Color`]: parsed,
      [`border${side}Style`]: style,
      [`border${side}Width`]: points,
    })),
  ) as Mutable;
};

const each = (
  names: ReadonlyArray<string>,
  key: (name: string) => string,
  value: unknown,
): Mutable => Object.fromEntries(names.map((name) => [key(name), value]));

const angle = (value: string | undefined) => {
  const match = /(-?\d*\.?\d*)(\w*)?/i.exec(value ?? '');
  const degrees = Number.parseFloat(match?.[1] ?? '');
  return match?.[2] === 'rad' ? (degrees * 180) / Math.PI : degrees;
};

const transformOperation = (name: string, values: ReadonlyArray<string>): Transform | undefined => {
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
};

const transform = (value: string): Mutable => {
  const parts = value.trim().split(/\)[ ,]|\)/);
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
};

const offsetKeyword = (value: number | string | undefined) => {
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
};

const castFloat = (value: number | string | undefined) =>
  typeof value === 'string' && /^-?(\d+\.?\d*|\d*\.\d+)$/.test(value)
    ? Number.parseFloat(value)
    : value;

const origin = (container: Container, value: string | number | undefined) => {
  const points = toPoints(container, value);
  return offsetKeyword(points) || castFloat(points);
};

const objectOffset = (container: Container, value: string | number | undefined) =>
  offsetKeyword(toPoints(container, value));

const objectPosition = (container: Container, value: string | number): Mutable => {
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
};

const transformOrigin = (container: Container, value: string | number): Mutable => {
  const parts = `${value}`.split(' ');
  const pair = parts.length === 1 ? [parts[0], 'center'] : [parts[0], parts[1]];
  const vertical = (part: string | undefined) => part === 'top' || part === 'bottom';
  const [x, y] = vertical(pair[0]) ? [pair[1], pair[0]] : pair;
  return { transformOriginX: origin(container, x), transformOriginY: origin(container, y) };
};

const fontWeights: Readonly<Record<string, number>> = {
  thin: 100,
  hairline: 100,
  ultralight: 200,
  extralight: 200,
  light: 300,
  normal: 400,
  medium: 500,
  semibold: 600,
  demibold: 600,
  bold: 700,
  ultrabold: 800,
  extrabold: 800,
  heavy: 900,
  black: 900,
};

const fontWeight = (value: string | number) => {
  if (!value) {
    return 400;
  }
  if (typeof value === 'number') {
    return value;
  }
  const keyword = value.toLowerCase();
  return Object.hasOwn(fontWeights, keyword)
    ? (fontWeights[keyword] ?? 400)
    : Number.parseInt(value, 10);
};

const ownFontSize = (container: Container, style: Style) =>
  toPoints(container, style.fontSize || 18) as number;

const lineHeight = (container: Container, value: string | number, style: Style) => {
  if (value === '') {
    return value;
  }
  const points = toPoints(container, value);
  const share = percent(points);
  if (share) {
    return (share / 100) * ownFontSize(container, style);
  }
  return Number.isNaN(Number(value)) ? points : (points as number) * ownFontSize(container, style);
};

const letterSpacing = (container: Container, value: string | number, style: Style) => {
  const points = toPoints(container, value);
  const share = percent(points);
  return share === undefined ? points : (share / 100) * ownFontSize(container, style);
};

const lengths: ReadonlySet<string> = new Set(lengthKeys);
const colors: ReadonlySet<string> = new Set(colorKeys);
const numbers: ReadonlySet<string> = new Set(numberKeys);

const tokens = (value: string) => value.trim().split(/\s+/).filter(Boolean);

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

const position = (container: Container, at: string | undefined) => {
  let [x = 'center', y = 'center'] = at === undefined ? [] : tokens(at);
  if (x === 'top' || x === 'bottom' || y === 'left' || y === 'right') {
    [x, y] = [y, x];
  }
  return {
    cx: horizontalShape[x] ?? pointsOf(container, x),
    cy: verticalShape[y] ?? pointsOf(container, y),
  };
};

const radius = (container: Container, token: string): Scalar =>
  token === '' || token === 'closest-side'
    ? 'closest-side'
    : token === 'farthest-side'
      ? 'farthest-side'
      : pointsOf(container, token);

const shapeOutside = (container: Container, value: string): ShapeOutside | undefined => {
  const match = /^([a-z-]+)\((.*)\)$/i.exec(value.trim());
  const name = match?.[1];
  const args = match?.[2] ?? '';
  switch (name) {
    case 'circle': {
      const [size = '', at] = args.split(/\bat\b/);
      return { type: 'circle', ...position(container, at), r: radius(container, size.trim()) };
    }
    case 'ellipse': {
      const [radii = '', at] = args.split(/\bat\b/);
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
        args.split(/\bround\b/)[0] ?? '',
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
};

const expand = (
  container: Container,
  style: Style,
  key: string,
  value: string | number,
): Mutable => {
  switch (key) {
    case 'fontWeight':
      return { fontWeight: fontWeight(value) };
    case 'lineHeight':
      return { lineHeight: lineHeight(container, value, style) };
    case 'letterSpacing':
      return { letterSpacing: letterSpacing(container, value, style) };
    case 'margin':
    case 'padding':
      return boxSides(container, key, value);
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
    case 'border':
    case 'borderTop':
    case 'borderRight':
    case 'borderBottom':
    case 'borderLeft':
    case 'borderColor':
    case 'borderStyle':
    case 'borderWidth':
    case 'borderRadius':
      return border(container, key, value);
    case 'transform':
      return transform(`${value}`);
    case 'transformOrigin':
      return transformOrigin(container, value);
    case 'shapeOutside': {
      const shape = shapeOutside(container, `${value}`);
      return shape === undefined ? {} : { shapeOutside: shape };
    }
    case 'transformOriginX':
    case 'transformOriginY':
      return { [key]: origin(container, value) };
    case 'objectPosition':
      return objectPosition(container, value);
    case 'objectPositionX':
    case 'objectPositionY':
      return { [key]: objectOffset(container, value) };
    default:
      if (lengths.has(key)) {
        return { [key]: toPoints(container, value) };
      }
      if (numbers.has(key)) {
        return { [key]: toNumber(value) };
      }
      if (colors.has(key)) {
        return { [key]: color(`${value}`) };
      }
      return { [key]: value };
  }
};

export const resolve = (container: Container, style: Style | undefined): Resolved => {
  const out: Mutable = {};
  for (const [key, value] of Object.entries(style ?? {})) {
    if (value !== undefined && value !== null) {
      Object.assign(out, expand(container, style ?? {}, key, value as string | number));
    }
  }
  if (out.float === 'left' || out.float === 'right') {
    out.position = 'absolute';
  }
  return out;
};
