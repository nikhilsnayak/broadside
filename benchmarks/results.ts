import type { Spread } from './stats.ts';
import type { Subject } from './suite.ts';

export interface Comparison {
  readonly measure: string;
  readonly original: string;
  readonly unit: 'ms' | 'kB';
  readonly broadside: Spread;
  readonly against: Spread;
}

export interface Results {
  readonly date: string;
  readonly machine: string;
  readonly load: { readonly start: number; readonly peak: number };
  readonly warmRender: ReadonlyArray<Comparison>;
  readonly coldStart: {
    readonly baseline: Spread;
    readonly added: ReadonlyArray<Comparison & { readonly total: Spread }>;
  };
  readonly bundleSize: {
    readonly gzipped: ReadonlyArray<Comparison>;
    readonly minified: ReadonlyArray<Comparison>;
  };
}

export function compare(
  { name, library }: Subject,
  unit: Comparison['unit'],
  { broadside, original }: { readonly broadside: Spread; readonly original: Spread },
): Comparison {
  return { measure: name, original: library, unit, broadside, against: original };
}
