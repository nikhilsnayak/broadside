import { cpus, loadavg, release, totalmem, type } from 'node:os';
import { gzipSync } from 'node:zlib';

import * as NodeRuntime from '@effect/platform-node/NodeRuntime';
import * as NodeServices from '@effect/platform-node/NodeServices';
import * as Console from 'effect/Console';
import * as Duration from 'effect/Duration';
import * as Effect from 'effect/Effect';
import * as FileSystem from 'effect/FileSystem';
import * as Ref from 'effect/Ref';

import { browserBundle, loaded, nodeBundles } from './bundle.ts';
import { coldStart, warmRender } from './measure.ts';
import { type Comparison, markdown, type Results } from './readme.ts';
import { exactly, spread } from './stats.ts';
import * as Suite from './suite.ts';

const quiet = 2;
const noisy = 3;
const coldRounds = 21;
const warmRounds = 15;
const lazy = ['prettier/', 'effect/dist/http/'];
const libraries = ['broadside', 'original'] as const;
const markers = ['<!-- results -->', '<!-- /results -->'] as const;

function load() {
  return loadavg()[0] ?? 0;
}

const untilQuiet = Effect.gen(function* () {
  if (load() >= quiet) {
    yield* Console.log(`Waiting for the load average to fall below ${quiet}…`);
  }
  while (load() >= quiet) {
    yield* Effect.sleep(Duration.seconds(20));
  }
});

function machine() {
  return [
    (cpus()[0]?.model ?? 'unknown CPU').replaceAll(/\((?:R|TM)\)| CPU @.*$/gu, ''),
    `${Math.round(totalmem() / 2 ** 30)} GB`,
    `${type()} ${release().replace(/-.*$/u, '')}`,
    `Node ${process.versions.node}`,
  ].join(' · ');
}

const sizes = Effect.fnUntraced(function* (file: string) {
  const output = yield* browserBundle(file);
  const bytes = loaded(output, lazy).map((chunk) =>
    Buffer.from(chunk.type === 'chunk' ? chunk.code : chunk.source),
  );
  return {
    minified: bytes.reduce((sum, chunk) => sum + chunk.length, 0) / 1024,
    gzipped: gzipSync(Buffer.concat(bytes), { level: 9 }).length / 1024,
  };
});

const program = Effect.gen(function* () {
  yield* Console.log('Building…');
  const built = yield* nodeBundles(Suite.files);
  const path = (file: string) => built.get(file) ?? file;
  yield* Console.log('Bundle size…');
  const bundles = yield* Effect.forEach(
    Suite.packages,
    (subject) =>
      Effect.all(
        {
          broadside: sizes(subject.files.broadside),
          original: sizes(subject.files.original),
        },
        { concurrency: 1 },
      ),
    { concurrency: 1 },
  );

  yield* untilQuiet;
  const start = load();
  const peak = yield* Ref.make(start);
  const sampled = <A, E, R>(effect: Effect.Effect<A, E, R>) =>
    effect.pipe(Effect.tap(() => Ref.update(peak, (highest) => Math.max(highest, load()))));

  yield* Console.log('Cold start…');
  const cold = new Map(Suite.files.map((file) => [file, [] as Array<number>]));
  const coldFiles = [
    Suite.baseline,
    ...Suite.packages.flatMap(({ files }) => [files.broadside, files.original]),
  ];
  for (let round = 0; round < coldRounds; round++) {
    for (const file of coldFiles) {
      const time = yield* sampled(coldStart(path(file)));
      cold.get(file)?.push(time);
    }
  }
  const baseline = cold.get(Suite.baseline) ?? [];
  const coldOf = (file: string) => cold.get(file) ?? [];

  yield* Console.log('Warm render…');
  const warm = new Map(
    Suite.warmRender.map((subject) => [
      subject,
      { broadside: [] as Array<number>, original: [] as Array<number> },
    ]),
  );
  for (let round = 0; round < warmRounds; round++) {
    for (const [subject, times] of warm) {
      const order = round % 2 === 0 ? libraries : libraries.toReversed();
      for (const library of order) {
        const time = yield* sampled(warmRender(path(subject.files[library]), subject.document));
        times[library].push(time);
      }
    }
  }

  const compared = (
    subject: Suite.Subject,
    unit: Comparison['unit'],
    broadside: Comparison['broadside'],
    against: Comparison['against'],
  ): Comparison => ({
    measure: subject.name,
    original: subject.original,
    unit,
    broadside,
    against,
  });
  const highest = yield* Ref.get(peak);
  const results: Results = {
    date: new Date().toISOString().slice(0, 10),
    machine: machine(),
    load: { start, peak: highest },
    warmRender: [...warm].map(([subject, times]) =>
      compared(subject, 'ms', spread(times.broadside), spread(times.original)),
    ),
    coldStart: {
      baseline: spread(baseline),
      added: Suite.packages.map((subject) => ({
        ...compared(
          subject,
          'ms',
          spread(
            coldOf(subject.files.broadside).map(
              (time, round) => time - (baseline[round] ?? Number.NaN),
            ),
          ),
          spread(coldOf(subject.files.original)),
        ),
        total: spread(coldOf(subject.files.broadside)),
      })),
    },
    bundleSize: {
      gzipped: Suite.packages.map((subject, index) =>
        compared(
          subject,
          'kB',
          exactly(bundles[index]?.broadside.gzipped ?? Number.NaN),
          exactly(bundles[index]?.original.gzipped ?? Number.NaN),
        ),
      ),
      minified: Suite.packages.map((subject, index) =>
        compared(
          subject,
          'kB',
          exactly(bundles[index]?.broadside.minified ?? Number.NaN),
          exactly(bundles[index]?.original.minified ?? Number.NaN),
        ),
      ),
    },
  };

  const report = markdown(results);
  yield* Console.log(`\n${report}\n`);
  if (results.load.peak > noisy) {
    return yield* Console.log(
      `The load average reached ${results.load.peak.toFixed(1)}, above ${noisy}, so this run is noisy: results.json and the README are unchanged.`,
    );
  }
  const fs = yield* FileSystem.FileSystem;
  yield* fs.writeFileString('results.json', `${JSON.stringify(results, null, 2)}\n`);
  const readme = yield* fs.readFileString('README.md');
  const [open, close] = markers;
  const from = readme.indexOf(open);
  const to = readme.indexOf(close);
  if (from === -1 || to < from) {
    return yield* Effect.die(new Error(`README.md needs ${open} and ${close} around the results.`));
  }
  yield* fs.writeFileString(
    'README.md',
    `${readme.slice(0, from + open.length)}\n\n${report}\n\n${readme.slice(to)}`,
  );
  yield* Console.log('Wrote results.json and README.md.');
});

program.pipe(Effect.provide(NodeServices.layer), NodeRuntime.runMain());
