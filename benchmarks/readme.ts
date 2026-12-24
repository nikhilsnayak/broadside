import type { Comparison, Results } from './results.ts';
import { type Spread, verdict } from './stats.ts';

function value(unit: Comparison['unit'], amount: number) {
  if (unit === 'kB') {
    return `${amount.toFixed(1)} kB`;
  }
  return `${amount.toFixed(amount < 10 ? 2 : 0)} ms`;
}

function ranged(unit: Comparison['unit'], { median, low, high }: Spread) {
  return low === high
    ? value(unit, median)
    : `${value(unit, median)} (${value(unit, low).replace(/ \w+$/u, '')}–${value(unit, high)})`;
}

function outcome({ unit, broadside, against }: Comparison) {
  switch (verdict(broadside, against)) {
    case 'tie':
      return 'tie';
    case 'faster':
      return `${(against.median / broadside.median).toFixed(1)}× ${unit === 'kB' ? 'smaller' : 'faster'}`;
    case 'slower':
      return `${(broadside.median / against.median).toFixed(1)}× ${unit === 'kB' ? 'larger' : 'slower'}`;
  }
}

function table(head: ReadonlyArray<string>, rows: ReadonlyArray<ReadonlyArray<string>>) {
  return [head, head.map(() => '---'), ...rows].map((row) => `| ${row.join(' | ')} |`).join('\n');
}

const packages = [
  { title: 'Email', original: 'react-email' },
  { title: 'PDF', original: 'react-pdf' },
] as const;

function comparedWith<A extends Comparison>(original: string, comparisons: ReadonlyArray<A>) {
  return comparisons.filter((comparison) => comparison.original === original);
}

function summaryOf(results: Results, original: string) {
  const rows = [
    ...comparedWith(original, results.warmRender).map((comparison) => ({
      comparison,
      label: `Warm render · ${comparison.measure}`,
    })),
    ...comparedWith(original, results.coldStart.added).map((comparison) => ({
      comparison,
      label: 'Cold start ¹',
    })),
    ...comparedWith(original, results.bundleSize.gzipped).map((comparison) => ({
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
  return table(
    ['Measure', 'Broadside', original],
    [
      ...comparedWith(original, results.warmRender).map((comparison) => [
        `Warm render · ${comparison.measure}`,
        ranged('ms', comparison.broadside),
        ranged('ms', comparison.against),
      ]),
      ...comparedWith(original, results.coldStart.added).flatMap((comparison) => [
        ['Cold start, in total', ranged('ms', comparison.total), ranged('ms', comparison.against)],
        ['Cold start, over effect/ui', ranged('ms', comparison.broadside), ''],
      ]),
      ...comparedWith(original, results.bundleSize.minified).map((comparison) => [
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
