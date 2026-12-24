import { cpus, release, totalmem, type } from 'node:os';

import * as NodeRuntime from '@effect/platform-node/NodeRuntime';
import * as NodeServices from '@effect/platform-node/NodeServices';
import * as Console from 'effect/Console';
import * as Effect from 'effect/Effect';

import { nodeBundles } from './bundle.ts';
import { measureBundleSize } from './bundleSize.ts';
import { untilQuiet, watchLoad } from './load.ts';
import { coldStart, warmRender } from './processes.ts';
import { publish } from './publish.ts';
import * as Suite from './suite.ts';
import { measureColdStart, measureWarmRender } from './timings.ts';

function machine() {
  return [
    (cpus()[0]?.model ?? 'unknown CPU').replaceAll(/\((?:R|TM)\)| CPU @.*$/gu, ''),
    `${Math.round(totalmem() / 2 ** 30)} GB`,
    `${type()} ${release().replace(/-.*$/u, '')}`,
    `Node ${process.versions.node}`,
  ].join(' · ');
}

const program = Effect.gen(function* () {
  yield* Console.log('Building…');
  const built = yield* nodeBundles(Suite.files);
  const path = (file: string) => built.get(file) ?? file;

  yield* Console.log('Bundle size…');
  const bundleSize = yield* measureBundleSize;

  yield* untilQuiet;
  const { sampled, reading } = yield* watchLoad;

  yield* Console.log('Cold start…');
  const cold = yield* measureColdStart((file) => sampled(coldStart(path(file))));

  yield* Console.log('Warm render…');
  const warm = yield* measureWarmRender((file, document) =>
    sampled(warmRender(path(file), document)),
  );

  const load = yield* reading;
  yield* publish({
    date: new Date().toISOString().slice(0, 10),
    machine: machine(),
    load,
    warmRender: warm,
    coldStart: cold,
    bundleSize,
  });
});

program.pipe(Effect.provide(NodeServices.layer), NodeRuntime.runMain());
