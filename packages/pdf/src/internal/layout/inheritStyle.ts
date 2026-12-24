// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/steps/resolveInheritance.ts

import type { ResolvedStyle } from '../style/resolvedStyle.ts';

export const inheritable = [
  'color',
  'fontFamily',
  'fontSize',
  'fontStyle',
  'fontWeight',
  'hyphens',
  'letterSpacing',
  'opacity',
  'textDecoration',
  'textTransform',
  'lineHeight',
  'textAlign',
] as const satisfies ReadonlyArray<keyof ResolvedStyle>;

export const inheritableInText = [...inheritable, 'backgroundColor'] as const;

export function inherit(
  style: ResolvedStyle,
  from: ResolvedStyle,
  keys: ReadonlyArray<(typeof inheritableInText)[number]>,
): ResolvedStyle {
  const inherited: Record<string, unknown> = {};
  for (const key of keys) {
    if (key in from) {
      inherited[key] = from[key];
    }
  }
  const decoration =
    'textDecoration' in style
      ? [from.textDecoration, style.textDecoration]
          .filter((value) => value && value !== 'none')
          .join(' ')
      : from.textDecoration;
  return 'textDecoration' in style || 'textDecoration' in from
    ? { ...inherited, ...style, textDecoration: decoration }
    : { ...inherited, ...style };
}
