export interface Spread {
  readonly median: number;
  readonly low: number;
  readonly high: number;
}

export type Verdict = 'faster' | 'tie' | 'slower';

const quantile = (sorted: ReadonlyArray<number>, q: number) => {
  const at = (sorted.length - 1) * q;
  const below = sorted[Math.floor(at)] ?? Number.NaN;
  const above = sorted[Math.ceil(at)] ?? Number.NaN;
  return below + (above - below) * (at - Math.floor(at));
};

export const spread = (values: ReadonlyArray<number>): Spread => {
  const sorted = values.toSorted((a, b) => a - b);
  return {
    median: quantile(sorted, 0.5),
    low: quantile(sorted, 0.25),
    high: quantile(sorted, 0.75),
  };
};

export const exactly = (value: number): Spread => ({ median: value, low: value, high: value });

export const verdict = (broadside: Spread, original: Spread): Verdict =>
  broadside.median > original.median ? 'slower' : broadside.high < original.low ? 'faster' : 'tie';
