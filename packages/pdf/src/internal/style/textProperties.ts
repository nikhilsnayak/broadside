// Ported from react-pdf's stylesheet (packages/stylesheet/src: resolve, utils/units,
// utils/offsetKeyword, utils/castFloat) and its `parseFloat` and `matchPercent` helpers
// (packages/fns), MIT License, Copyright (c) 2017-present Diego Muracciole.

import type { Style } from '../../Pdf.ts';
import { type Container, toPoints, percent } from './units.ts';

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

export function fontWeight(value: string | number) {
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
}

function ownFontSize(container: Container, style: Style) {
  return toPoints(container, style.fontSize || 18) as number;
}

export function lineHeight(container: Container, value: string | number, style: Style) {
  if (value === '') {
    return value;
  }
  const points = toPoints(container, value);
  const share = percent(points);
  if (share) {
    return (share / 100) * ownFontSize(container, style);
  }
  return Number.isNaN(Number(value)) ? points : (points as number) * ownFontSize(container, style);
}

export function letterSpacing(container: Container, value: string | number, style: Style) {
  const points = toPoints(container, value);
  const share = percent(points);
  return share === undefined ? points : (share / 100) * ownFontSize(container, style);
}
