// Ported from react-pdf's layout (packages/layout/src: steps/resolvePageSizes,
// steps/resolveStyles, steps/resolvePagePaddings, steps/resolvePercentHeight,
// steps/resolveInheritance, steps/resolveDimensions, steps/resolvePercentRadius,
// steps/resolveOrigins, steps/resolveZIndex, yoga and node), MIT License, Copyright (c)
// 2017-present Diego Muracciole.
// Ported from react-pdf's stylesheet (packages/stylesheet/src: resolve, utils/units,
// utils/offsetKeyword, utils/castFloat) and its `parseFloat` and `matchPercent` helpers
// (packages/fns), MIT License, Copyright (c) 2017-present Diego Muracciole.

export function fixedPercent(value: number | string | undefined, of: number) {
  const share = percent(value);
  return share === undefined ? value : (share / 100) * of;
}

export function numberOrZero(value: number | string | undefined) {
  return typeof value === 'number' ? value : 0;
}

export interface Container {
  readonly width: number;
  readonly height: number;
  readonly dpi: number;
  readonly remBase: number;
}

const valuePattern = /^(-?\d*\.?\d+)(in|mm|cm|pt|vh|vw|px|rem)?$/u;

export function toPoints(
  container: Container,
  value: string | number | undefined,
): number | string | undefined {
  return typeof value === 'string' ? pointsOf(container, value) : value;
}

export function pointsOf(container: Container, value: string): number | string {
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
}

const percentPattern = /(-?\d+\.?\d*)%/u;

export function percent(value: unknown): number | undefined {
  const match = percentPattern.exec(String(value));
  return match === null ? undefined : Number.parseFloat(match[1] ?? '');
}

export function toNumber(value: string | number) {
  return typeof value === 'string' ? Number.parseFloat(value) : value;
}
