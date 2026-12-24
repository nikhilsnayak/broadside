import * as Console from 'effect/Console';
import * as Effect from 'effect/Effect';
import * as FileSystem from 'effect/FileSystem';

import { markdown } from './readme.ts';
import type { Results } from './results.ts';

const noisy = 3;
const open = '<!-- results -->';
const close = '<!-- /results -->';

export const publish = Effect.fnUntraced(function* (results: Results) {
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
