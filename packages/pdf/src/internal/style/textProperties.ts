// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/stylesheet/src/resolve/text.ts

import type { Style } from '../../Pdf.ts';
import { percent, toPoints, type Container } from './units.ts';

const defaultFontSize = 18;

const fontWeights: ReadonlyMap<string, number> = new Map([
  ['thin', 100],
  ['hairline', 100],
  ['ultralight', 200],
  ['extralight', 200],
  ['light', 300],
  ['normal', 400],
  ['medium', 500],
  ['semibold', 600],
  ['demibold', 600],
  ['bold', 700],
  ['ultrabold', 800],
  ['extrabold', 800],
  ['heavy', 900],
  ['black', 900],
]);

export function fontSizeOf(container: Container, value: Style['fontSize']) {
  return toPoints(container, value || defaultFontSize) as number;
}

export function fontWeight(value: string | number) {
  if (!value) {
    return 400;
  }
  if (typeof value === 'number') {
    return value;
  }
  return fontWeights.get(value.toLowerCase()) ?? Number.parseInt(value, 10);
}

export function lineHeight(container: Container, value: string | number, fontSize: number) {
  if (value === '') {
    return value;
  }
  const points = toPoints(container, value);
  const percentage = percent(points);
  if (percentage) {
    return (percentage / 100) * fontSize;
  }
  const isMultiplier = !Number.isNaN(Number(value));
  return isMultiplier ? (points as number) * fontSize : points;
}

export function letterSpacing(container: Container, value: string | number, fontSize: number) {
  const points = toPoints(container, value);
  const percentage = percent(points);
  return percentage === undefined ? points : (percentage / 100) * fontSize;
}
