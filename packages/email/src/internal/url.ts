// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - Effect: packages/effect/src/ui/html/internal/url.ts

// oxlint-disable-next-line no-control-regex -- Browsers skip control characters in a URL's scheme
const ignored = /[\u0000-\u0020]/gu;

const urlAttributes: ReadonlySet<string> = new Set([
  'href',
  'src',
  'action',
  'formaction',
  'xlink:href',
  'data',
]);

export function blockedAttribute(name: string, value: string): boolean {
  if (!urlAttributes.has(name.toLowerCase())) {
    return false;
  }
  const scheme = value
    .slice(0, value.indexOf(':') + 1)
    .replaceAll(ignored, '')
    .toLowerCase();
  return scheme === 'javascript:' || scheme === 'vbscript:';
}
