// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - pdfkit: lib/document.js, lib/mixins/annotations.js, lib/mixins/vector.js

import type { Rect } from '../text/attributedString.ts';

export type Matrix = readonly [number, number, number, number, number, number];

export const identity: Matrix = [1, 0, 0, 1, 0, 0];

export function isIdentity(matrix: Matrix) {
  return matrix.every((value, index) => value === identity[index]);
}

export function multiply([m0, m1, m2, m3, m4, m5]: Matrix, [a, b, c, d, e, f]: Matrix): Matrix {
  return [
    m0 * a + m2 * b,
    m1 * a + m3 * b,
    m0 * c + m2 * d,
    m1 * c + m3 * d,
    m0 * e + m2 * f + m4,
    m1 * e + m3 * f + m5,
  ];
}

export function toRadians(degrees: number) {
  return (degrees * Math.PI) / 180;
}

export function rotationAbout(x: number, y: number, degrees: number): Matrix {
  const cos = Math.cos(toRadians(degrees));
  const sin = Math.sin(toRadians(degrees));
  return [cos, sin, -sin, cos, x - (x * cos - y * sin), y - (x * sin + y * cos)];
}

export function transformedBounds([m0, m1, m2, m3, m4, m5]: Matrix, rect: Rect) {
  const originX = m0 * rect.x + m2 * rect.y + m4;
  const originY = m1 * rect.x + m3 * rect.y + m5;
  const widthX = m0 * rect.width;
  const widthY = m1 * rect.width;
  const heightX = m2 * rect.height;
  const heightY = m3 * rect.height;
  return [
    originX + Math.min(widthX, 0) + Math.min(heightX, 0),
    originY + Math.min(widthY, 0) + Math.min(heightY, 0),
    originX + Math.max(widthX, 0) + Math.max(heightX, 0),
    originY + Math.max(widthY, 0) + Math.max(heightY, 0),
  ] as const;
}
