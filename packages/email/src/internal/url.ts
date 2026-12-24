// Ported from Effect's `effect/src/ui/html/internal/url.ts`,
// MIT License, Copyright (c) 2023 Effectful Technologies Inc.
// oxlint-disable-next-line no-control-regex -- Browsers skip control characters in a URL's scheme
const ignored = /[\u0000-\u0020]/gu;
const schemePattern = /^[a-zA-Z][a-zA-Z0-9+.-]*$/u;

const urlAttributes: ReadonlySet<string> = new Set([
  'href',
  'src',
  'action',
  'formaction',
  'xlink:href',
  'data',
]);

function scheme(url: string): string | undefined {
  const colon = url.indexOf(':');
  if (colon === -1) {
    return undefined;
  }
  const found = url.slice(0, colon).replaceAll(ignored, '');
  return schemePattern.test(found) ? found.toLowerCase() : undefined;
}

export function blockedAttribute(name: string, value: string): boolean {
  if (!urlAttributes.has(name.toLowerCase())) {
    return false;
  }
  const found = scheme(value);
  return found === 'javascript' || found === 'vbscript';
}
