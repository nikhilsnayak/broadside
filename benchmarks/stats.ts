export interface Spread {
  readonly median: number;
  readonly low: number;
  readonly high: number;
}

export type Verdict = 'faster' | 'tie' | 'slower';

function quantile(sorted: ReadonlyArray<number>, q: number) {
  const at = (sorted.length - 1) * q;
  const below = sorted[Math.floor(at)] ?? Number.NaN;
  const above = sorted[Math.ceil(at)] ?? Number.NaN;
  return below + (above - below) * (at - Math.floor(at));
}

export function spread(values: ReadonlyArray<number>): Spread {
  const sorted = values.toSorted((a, b) => a - b);
  return {
    median: quantile(sorted, 0.5),
    low: quantile(sorted, 0.25),
    high: quantile(sorted, 0.75),
  };
}

export function exactly(value: number): Spread {
  return { median: value, low: value, high: value };
}

export function verdict(broadside: Spread, original: Spread): Verdict {
  if (broadside.median > original.median) {
    return 'slower';
  }
  return broadside.high < original.low ? 'faster' : 'tie';
}
