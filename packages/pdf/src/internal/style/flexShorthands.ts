// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/stylesheet/src/resolve/flex.ts, packages/stylesheet/src/resolve/gap.ts

import type { MutableStyle } from './resolvedStyle.ts';
import { toNumber, toPoints, type Container } from './units.ts';

const flexKeywords: Readonly<Record<string, ReadonlyArray<string>>> = {
  auto: ['1', '1', 'auto'],
  none: ['0', '0', 'auto'],
  initial: ['0', '1', 'auto'],
};

export function flex(container: Container, value: string | number): MutableStyle {
  const [grow, shrink, basis] = flexKeywords[value] ?? `${value}`.split(' ');
  return {
    flexGrow: toNumber(grow || 1),
    flexShrink: toNumber(shrink || 1),
    flexBasis: toPoints(container, basis || 0),
  };
}

export function gap(container: Container, value: string | number): MutableStyle {
  const [row, column = row] = `${value}`.split(' ');
  return { rowGap: toPoints(container, row), columnGap: toPoints(container, column) };
}
