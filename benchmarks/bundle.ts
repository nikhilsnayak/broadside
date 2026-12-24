import { fileURLToPath, pathToFileURL } from 'node:url';

import * as Effect from 'effect/Effect';
import { build, type InlineConfig, type Plugin, type Rolldown } from 'vite-plus';

const root = fileURLToPath(new URL('./', import.meta.url));

function nameOf(file: string) {
  return file.replace(/\.tsx?$/u, '');
}

const published = {
  '@broadside/email/kit': fileURLToPath(
    new URL('../packages/email/dist/kit/index.js', import.meta.url),
  ),
  '@broadside/email': fileURLToPath(new URL('../packages/email/dist/index.js', import.meta.url)),
  '@broadside/pdf/kit': fileURLToPath(
    new URL('../packages/pdf/dist/kit/index.js', import.meta.url),
  ),
  '@broadside/pdf': fileURLToPath(new URL('../packages/pdf/dist/index.js', import.meta.url)),
};

const examples = fileURLToPath(new URL('../examples/', import.meta.url));

const sourceUrls: Plugin = {
  name: 'source-urls',
  transform: (code, id) =>
    id.startsWith(examples) && code.includes('import.meta.url')
      ? code.replaceAll('import.meta.url', JSON.stringify(pathToFileURL(id).href))
      : undefined,
};

const shared = {
  plugins: [sourceUrls],
  root,
  configFile: false,
  logLevel: 'silent',
  mode: 'production',
  define: { 'process.env.NODE_ENV': '"production"' },
  oxc: { jsx: { development: false } },
} satisfies InlineConfig;

function outputOf(result: Awaited<ReturnType<typeof build>>) {
  const [only, ...rest] = Array.isArray(result) ? result : [result];
  return only !== undefined && rest.length === 0 && 'output' in only
    ? Effect.succeed(only.output)
    : Effect.die(new Error('Expected one build output'));
}

export function browserBundle(file: string) {
  return Effect.promise(() =>
    build({
      ...shared,
      build: {
        write: false,
        minify: true,
        lib: {
          entry: `entries/${file}`,
          formats: ['es'],
          fileName: nameOf(file).replace('/', '-'),
        },
      },
    }),
  ).pipe(Effect.flatMap(outputOf));
}

export function loaded(
  output: ReadonlyArray<Rolldown.OutputChunk | Rolldown.OutputAsset>,
  lazy: ReadonlyArray<string>,
) {
  return output.filter(
    (file) =>
      file.type === 'asset' ||
      !file.moduleIds.every((id) => lazy.some((path) => id.includes(`/node_modules/${path}`))),
  );
}

export function nodeBundles(files: ReadonlyArray<string>) {
  return Effect.promise(() =>
    build({
      ...shared,
      build: {
        ssr: true,
        outDir: 'dist/node',
        emptyOutDir: true,
        rolldownOptions: {
          input: Object.fromEntries(files.map((file) => [nameOf(file), `entries/${file}`])),
          external: (id) => !(/^[./\0]/u.test(id) || id.startsWith('@broadside/examples-')),
          output: { entryFileNames: '[name].js', paths: published },
        },
      },
    }),
  ).pipe(
    Effect.as(new Map(files.map((file) => [file, `${root}dist/node/${nameOf(file)}.js`] as const))),
  );
}
