import * as NodeRuntime from '@effect/platform-node/NodeRuntime';
import * as NodeServices from '@effect/platform-node/NodeServices';
import * as Console from 'effect/Console';
import * as Effect from 'effect/Effect';
import * as FileSystem from 'effect/FileSystem';
import * as Path from 'effect/Path';

import { examples } from './examples.ts';

const program = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const out = yield* path.fromFileUrl(new URL('./out/', import.meta.url));
  yield* fs.makeDirectory(out, { recursive: true });
  yield* Effect.forEach(
    examples,
    Effect.fnUntraced(function* ({ name, parts }) {
      const { html, text } = yield* parts;
      yield* fs.writeFileString(path.join(out, `${name}.html`), html);
      yield* fs.writeFileString(path.join(out, `${name}.txt`), text);
      yield* Console.log(`out/${name}.html, out/${name}.txt`);
    }),
    { concurrency: 1 },
  );
});

program.pipe(Effect.provide(NodeServices.layer), NodeRuntime.runMain());
