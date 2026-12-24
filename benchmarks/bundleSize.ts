import { gzipSync } from 'node:zlib';

import * as Effect from 'effect/Effect';
import type { Rolldown } from 'vite-plus';

import { browserBundle } from './bundle.ts';
import { compare, type Results } from './results.ts';
import { exactly } from './stats.ts';
import * as Suite from './suite.ts';

const loadedOnDemand = ['prettier/', 'effect/dist/http/'];

function loadedByARender(file: Rolldown.OutputChunk | Rolldown.OutputAsset) {
  return (
    file.type === 'asset' ||
    !file.moduleIds.every((id) =>
      loadedOnDemand.some((path) => id.includes(`/node_modules/${path}`)),
    )
  );
}

const sizeOf = Effect.fnUntraced(function* (file: string) {
  const output = yield* browserBundle(file);
  const bytes = output
    .filter(loadedByARender)
    .map((chunk) => Buffer.from(chunk.type === 'chunk' ? chunk.code : chunk.source));

  return {
    minified: exactly(bytes.reduce((sum, chunk) => sum + chunk.length, 0) / 1024),
    gzipped: exactly(gzipSync(Buffer.concat(bytes), { level: 9 }).length / 1024),
  };
});

export const measureBundleSize = Effect.gen(function* () {
  const bundles = yield* Effect.forEach(
    Suite.packages,
    Effect.fnUntraced(function* (subject) {
      const broadside = yield* sizeOf(subject.files.broadside);
      const original = yield* sizeOf(subject.files.original);

      return { subject, broadside, original };
    }),
    { concurrency: 1 },
  );
  const comparedBy = (size: 'gzipped' | 'minified') =>
    bundles.map(({ subject, broadside, original }) =>
      compare(subject, 'kB', { broadside: broadside[size], original: original[size] }),
    );

  return {
    gzipped: comparedBy('gzipped'),
    minified: comparedBy('minified'),
  } satisfies Results['bundleSize'];
});
