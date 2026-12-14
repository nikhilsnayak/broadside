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
    Effect.fnUntraced(function* ({ name, pdf }) {
      const bytes = yield* pdf;
      yield* fs.writeFile(path.join(out, `${name}.pdf`), bytes);
      yield* Console.log(`out/${name}.pdf`);
    }),
  );
});

program.pipe(Effect.provide(NodeServices.layer), NodeRuntime.runMain);
