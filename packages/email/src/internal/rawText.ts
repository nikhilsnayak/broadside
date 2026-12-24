// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - Effect: packages/effect/src/ui/html/internal/headAttributes.ts
// - React: packages/react-dom-bindings/src/server/ReactFizzConfigDOM.js

export function headStyle(css: string): string {
  return css
    .replaceAll(/\r\n?/gu, '\n')
    .replaceAll('\u0000', '\uFFFD')
    .replaceAll(/<(?=\/[Ss][Tt][Yy][Ll][Ee])/gu, '<\\');
}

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
