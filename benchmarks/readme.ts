import type { Spread } from './stats.ts';
import { verdict } from './stats.ts';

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

function value(unit: Comparison['unit'], amount: number) {
  return unit === 'kB'
    ? `${amount.toFixed(1)} kB`
    : `${amount < 10 ? amount.toFixed(2) : amount.toFixed(0)} ms`;
}

function ranged(unit: Comparison['unit'], { median, low, high }: Spread) {
  return low === high
    ? value(unit, median)
    : `${value(unit, median)} (${value(unit, low).replace(/ \w+$/u, '')}–${value(unit, high)})`;
}

function better(unit: Comparison['unit']) {
  return unit === 'kB' ? 'smaller' : 'faster';
}
function worse(unit: Comparison['unit']) {
  return unit === 'kB' ? 'larger' : 'slower';
}

function outcome({ unit, broadside, against }: Comparison) {
  const result = verdict(broadside, against);
  return result === 'tie'
    ? 'tie'
    : result === 'faster'
      ? `${(against.median / broadside.median).toFixed(1)}× ${better(unit)}`
      : `${(broadside.median / against.median).toFixed(1)}× ${worse(unit)}`;
}

function table(head: ReadonlyArray<string>, rows: ReadonlyArray<ReadonlyArray<string>>) {
  return [head, head.map(() => '---'), ...rows].map((row) => `| ${row.join(' | ')} |`).join('\n');
}

const packages = [
  { title: 'Email', original: 'react-email' },
  { title: 'PDF', original: 'react-pdf' },
] as const;

function summaryOf(results: Results, original: string) {
  const of = <A extends Comparison>(comparisons: ReadonlyArray<A>) =>
    comparisons.filter((comparison) => comparison.original === original);
  const rows = [
    ...of(results.warmRender).map((comparison) => ({
      comparison,
      label: `Warm render · ${comparison.measure}`,
    })),
    ...of(results.coldStart.added).map((comparison) => ({ comparison, label: 'Cold start ¹' })),
    ...of(results.bundleSize.gzipped).map((comparison) => ({
      comparison,
      label: 'Bundle, gzipped',
    })),
  ];
  return table(
    ['Measure', 'Broadside', original, 'Broadside is'],
    rows.map(({ comparison, label }) => [
      label,
      value(comparison.unit, comparison.broadside.median),
      value(comparison.unit, comparison.against.median),
      outcome(comparison),
    ]),
  );
}

function detailsOf(results: Results, original: string) {
  const of = <A extends Comparison>(comparisons: ReadonlyArray<A>) =>
    comparisons.filter((comparison) => comparison.original === original);
  return table(
    ['Measure', 'Broadside', original],
    [
      ...of(results.warmRender).map((comparison) => [
        `Warm render · ${comparison.measure}`,
        ranged('ms', comparison.broadside),
        ranged('ms', comparison.against),
      ]),
      ...of(results.coldStart.added).flatMap((comparison) => [
        ['Cold start, in total', ranged('ms', comparison.total), ranged('ms', comparison.against)],
        ['Cold start, over effect/ui', ranged('ms', comparison.broadside), ''],
      ]),
      ...of(results.bundleSize.minified).map((comparison) => [
        'Bundle, minified',
        ranged('kB', comparison.broadside),
        ranged('kB', comparison.against),
      ]),
    ],
  );
}

export function markdown(results: Results) {
  const totals = results.coldStart.added.map(
    (comparison) => `${value('ms', comparison.total.median)} for ${comparison.measure}`,
  );
  return `${results.date} · ${results.machine} · load ${results.load.start.toFixed(1)} → peak ${results.load.peak.toFixed(1)}

${packages.map(({ title, original }) => `### ${title}\n\n${summaryOf(results, original)}`).join('\n\n')}

¹ The time Broadside adds to an app that already loads effect/ui, which takes
${value('ms', results.coldStart.baseline.median)} alone. In total: ${totals.join(' and ')}.

<details>
<summary>Medians with their interquartile ranges</summary>

${packages.map(({ title, original }) => `#### ${title}\n\n${detailsOf(results, original)}`).join('\n\n')}

Cold start of effect/ui alone: ${ranged('ms', results.coldStart.baseline)}.

</details>`;
}
