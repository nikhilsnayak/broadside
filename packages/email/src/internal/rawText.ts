// Ported from effect/ui's `styleText`,
// MIT License, Copyright (c) 2023 Effectful Technologies Inc.
export function headStyle(css: string): string {
  return css
    .replaceAll(/\r\n?/gu, '\n')
    .replaceAll('\u0000', '�')
    .replaceAll(/<(?=\/[Ss][Tt][Yy][Ll][Ee])/gu, '<\\');
}

// `style` and `script` are ported from React DOM's server renderer,
// MIT License, Copyright (c) Meta Platforms, Inc. and affiliates.
export function style(text: string): string {
  return text.replaceAll(/(?<=<\/?)[Ss](?=[Tt][Yy][Ll][Ee])/gu, (s) =>
    s === 's' ? '\\73 ' : '\\53 ',
  );
}

export function script(text: string): string {
  return text.replaceAll(/(?<=<\/?)[Ss](?=[Cc][Rr][Ii][Pp][Tt])/gu, (s) =>
    s === 's' ? '\\u0073' : '\\u0053',
  );
}
