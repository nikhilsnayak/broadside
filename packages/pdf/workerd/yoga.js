// Follows yoga-layout's loader (dist/src/load.js), MIT License, Copyright (c) Facebook, Inc. and
// its affiliates.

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
