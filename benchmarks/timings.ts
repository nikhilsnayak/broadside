import * as Effect from 'effect/Effect';

import { compare, type Results } from './results.ts';
import { spread } from './stats.ts';
import * as Suite from './suite.ts';

const coldRounds = 21;
const warmRounds = 15;
const sides = ['broadside', 'original'] as const;

export const measureColdStart = Effect.fnUntraced(function* <E, R>(
  time: (file: string) => Effect.Effect<number, E, R>,
) {
  const baseline: Array<number> = [];
  const timings = Suite.packages.map((subject) => ({
    subject,
    added: [] as Array<number>,
    total: [] as Array<number>,
    original: [] as Array<number>,
  }));
  for (let round = 0; round < coldRounds; round++) {
    const alone = yield* time(Suite.baseline);
    baseline.push(alone);
    for (const { subject, added, total, original } of timings) {
      const broadside = yield* time(subject.files.broadside);
      added.push(broadside - alone);
      total.push(broadside);
      const theirs = yield* time(subject.files.original);
      original.push(theirs);
    }
  }

  return {
    baseline: spread(baseline),
    added: timings.map(({ subject, added, total, original }) => ({
      ...compare(subject, 'ms', { broadside: spread(added), original: spread(original) }),
      total: spread(total),
    })),
  } satisfies Results['coldStart'];
});

export const measureWarmRender = Effect.fnUntraced(function* <E, R>(
  time: (file: string, document: string) => Effect.Effect<number, E, R>,
) {
  const timings = Suite.documents.map((subject) => ({
    subject,
    times: { broadside: [] as Array<number>, original: [] as Array<number> },
  }));
  for (let round = 0; round < warmRounds; round++) {
    const order = round % 2 === 0 ? sides : sides.toReversed();
    for (const { subject, times } of timings) {
      for (const side of order) {
        const elapsed = yield* time(subject.files[side], subject.name);
        times[side].push(elapsed);
      }
    }
  }

  return timings.map(({ subject, times }) =>
    compare(subject, 'ms', {
      broadside: spread(times.broadside),
      original: spread(times.original),
    }),
  );
});
