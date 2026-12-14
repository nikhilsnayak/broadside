import { NodeRuntime, NodeServices } from '@effect/platform-node';
import { Console, Effect, FileSystem, Path } from 'effect';

import { examples } from './examples.ts';

const program = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const out = yield* path.fromFileUrl(new URL('./out/', import.meta.url));
  yield* fs.makeDirectory(out, { recursive: true });
  yield* Effect.forEach(
    examples,
    Effect.fnUntraced(function* ({ name, html, text }) {
      const rendered = yield* html;
      const plain = yield* text;
      yield* fs.writeFileString(path.join(out, `${name}.html`), rendered);
      yield* fs.writeFileString(path.join(out, `${name}.txt`), plain);
      yield* Console.log(`out/${name}.html, out/${name}.txt`);
    }),
  );
});

program.pipe(Effect.provide(NodeServices.layer), NodeRuntime.runMain);
