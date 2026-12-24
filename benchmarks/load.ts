import { loadavg } from 'node:os';

import * as Console from 'effect/Console';
import * as Duration from 'effect/Duration';
import * as Effect from 'effect/Effect';
import * as Ref from 'effect/Ref';

const quiet = 2;

function load() {
  return loadavg()[0] ?? 0;
}

export const untilQuiet = Effect.gen(function* () {
  if (load() >= quiet) {
    yield* Console.log(`Waiting for the load average to fall below ${quiet}…`);
  }
  while (load() >= quiet) {
    yield* Effect.sleep(Duration.seconds(20));
  }
});

export const watchLoad = Effect.gen(function* () {
  const start = load();
  const highest = yield* Ref.make(start);

  return {
    sampled: <A, E, R>(effect: Effect.Effect<A, E, R>) =>
      effect.pipe(Effect.tap(() => Ref.update(highest, (peak) => Math.max(peak, load())))),
    reading: Ref.get(highest).pipe(Effect.map((peak) => ({ start, peak }))),
  };
});
