// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - Yoga: dist/src/load.js in yoga-layout

import load from './yoga/binaries/yoga-wasm-base64-esm.js';
import wasm from './yoga/binaries/yoga.wasm';
import wrapAssembly from './yoga/src/wrapAssembly.js';

export * from './yoga/src/generated/YGEnums.js';

function instantiateWasm(imports, receive) {
  receive(new WebAssembly.Instance(wasm, imports));
  return {};
}

export async function loadYoga() {
  return wrapAssembly(await load({ instantiateWasm }));
}
