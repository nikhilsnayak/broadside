// Ported from effect/ui's `styleText`,
// MIT License, Copyright (c) 2023 Effectful Technologies Inc.
export const headStyle = (css: string): string =>
  css
    .replaceAll(/\r\n?/gu, '\n')
    .replaceAll('\u0000', '�')
    .replaceAll(/<(?=\/style)/gi, '<\\');

// `style` and `script` are ported from React DOM's server renderer,
// MIT License, Copyright (c) Meta Platforms, Inc. and affiliates.
export const style = (text: string): string =>
  text.replaceAll(/(?<=<\/?)s(?=tyle)/gi, (s) => (s === 's' ? '\\73 ' : '\\53 '));

export const script = (text: string): string =>
  text.replaceAll(/(?<=<\/?)s(?=cript)/gi, (s) => (s === 's' ? '\\u0073' : '\\u0053'));
