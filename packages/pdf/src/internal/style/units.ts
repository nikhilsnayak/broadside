// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/fns/src/matchPercent.ts, packages/fns/src/parseFloat.ts,
//   packages/layout/src/steps/resolvePagePaddings.ts,
//   packages/layout/src/steps/resolvePercentHeight.ts, packages/stylesheet/src/utils/units.ts

export interface Container {
  readonly width: number;
  readonly height: number;
  readonly dpi: number;
}

const pointsPerRem = 18;

const lengthPattern = /^(-?\d*\.?\d+)(in|mm|cm|pt|vh|vw|px|rem)?$/u;

export function toPoints(
  container: Container,
  value: string | number | undefined,
): number | string | undefined {
  return typeof value === 'string' ? pointsOf(container, value) : value;
}

export function pointsOf(container: Container, value: string): number | string {
  const match = lengthPattern.exec(value);
  if (match === null) {
    return value;
  }
  const [, digits = '', unit] = match;
  const amount = Number.parseFloat(digits);
  switch (unit) {
    case 'rem':
      return amount * pointsPerRem;
    case 'in':
      return amount * 72;
    case 'mm':
      return amount * (72 / 25.4);
    case 'cm':
      return amount * (72 / 2.54);
    case 'vh':
      return amount * (container.height / 100);
    case 'vw':
      return amount * (container.width / 100);
    case 'px':
      return Math.round(amount * (72 / container.dpi));
    default:
      return amount;
  }
}

const percentPattern = /(-?\d+\.?\d*)%/u;

export function percent(value: unknown): number | undefined {
  const match = percentPattern.exec(String(value));
  return match === null ? undefined : Number.parseFloat(match[1] ?? '');
}

export function fixedPercent(value: number | string | undefined, whole: number) {
  const percentage = percent(value);
  return percentage === undefined ? value : (percentage / 100) * whole;
}

export function toNumber(value: string | number) {
  return typeof value === 'string' ? Number.parseFloat(value) : value;
}

export function numberOrZero(value: number | string | undefined) {
  return typeof value === 'number' ? value : 0;
}
