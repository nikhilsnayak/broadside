import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(new URL('../packages/pdf/package.json', import.meta.url));
const source = new URL('../', pathToFileURL(require.resolve('yoga-layout/load')));
const target = new URL('../packages/pdf/workerd/yoga/', import.meta.url);

rmSync(target, { recursive: true, force: true });
mkdirSync(new URL('src/generated/', target), { recursive: true });
mkdirSync(new URL('binaries/', target));

for (const file of ['src/wrapAssembly.js', 'src/generated/YGEnums.js']) {
  copyFileSync(new URL(file, source), new URL(file, target));
}

const loader = 'binaries/yoga-wasm-base64-esm.js';
const code = readFileSync(new URL(loader, source), 'utf8');
const embedded = code.match(/data:application\/octet-stream;base64,([\w+/=]+)/u);
if (embedded?.[1] === undefined) {
  throw new Error(`yoga-layout's ${loader} no longer embeds its WebAssembly as base64.`);
}
writeFileSync(new URL('binaries/yoga.wasm', target), Buffer.from(embedded[1], 'base64'));
writeFileSync(new URL(loader, target), code.replace(embedded[0], 'yoga.wasm'));
