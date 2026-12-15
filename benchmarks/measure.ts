import * as Effect from 'effect/Effect';
import * as ChildProcess from 'effect/process/ChildProcess';
import * as ChildProcessSpawner from 'effect/process/ChildProcessSpawner';

export const warmup = { renders: 20, milliseconds: 1000 };
export const samples = 50;

const cold = (file: string) => `
const start = performance.now();
const { main } = await import(${JSON.stringify(file)});
await main();
console.log(performance.now() - start);`;

const warm = (file: string, document: string) => `
const { documents } = await import(${JSON.stringify(file)});
const render = documents[${JSON.stringify(document)}];
const warming = performance.now();
for (let index = 0; index < ${warmup.renders} || performance.now() - warming < ${warmup.milliseconds}; index++) {
  await render();
}
const times = [];
for (let index = 0; index < ${samples}; index++) {
  const start = performance.now();
  await render();
  times.push(performance.now() - start);
}
times.sort((a, b) => a - b);
console.log((times[${samples / 2 - 1}] + times[${samples / 2}]) / 2);`;

const run = Effect.fnUntraced(function* (script: string) {
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const output = yield* spawner.string(
    ChildProcess.make('node', ['--input-type=module', '-e', script], {
      env: { NODE_ENV: 'production' },
      extendEnv: true,
    }),
    { includeStderr: true },
  );
  if (!/^\d+(?:\.\d+)?\n?$/u.test(output)) {
    return yield* Effect.die(new Error(`A benchmark process failed:\n${output}`));
  }
  return Number(output);
});

export const coldStart = (file: string) => run(cold(file));

export const warmRender = (file: string, document: string) => run(warm(file, document));
