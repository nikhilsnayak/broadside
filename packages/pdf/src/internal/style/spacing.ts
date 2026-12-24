// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/stylesheet/src/resolve/boxModel.ts,
//   packages/stylesheet/src/resolve/margins.ts, packages/stylesheet/src/resolve/paddings.ts

import type { MutableStyle } from './resolvedStyle.ts';
import { toPoints, type Container } from './units.ts';

const sidesOf = {
  margin: ['marginTop', 'marginRight', 'marginBottom', 'marginLeft'],
  marginHorizontal: ['marginRight', 'marginLeft'],
  marginVertical: ['marginTop', 'marginBottom'],
  marginTop: ['marginTop'],
  marginRight: ['marginRight'],
  marginBottom: ['marginBottom'],
  marginLeft: ['marginLeft'],
  padding: ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'],
  paddingHorizontal: ['paddingRight', 'paddingLeft'],
  paddingVertical: ['paddingTop', 'paddingBottom'],
  paddingTop: ['paddingTop'],
  paddingRight: ['paddingRight'],
  paddingBottom: ['paddingBottom'],
  paddingLeft: ['paddingLeft'],
} as const;

type SpacingKey = keyof typeof sidesOf;

export function isSpacingKey(key: string): key is SpacingKey {
  return Object.hasOwn(sidesOf, key);
}

const units = new Set(['px', 'in', 'mm', 'cm', 'pt', '%', 'vw', 'vh', 'rem', '']);
const numberPrefix = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/iu;

function isLength(word: string) {
  const number = numberPrefix.exec(word);
  return number !== null && units.has(word.slice(number[0].length));
}

export function spacing(
  container: Container,
  key: SpacingKey,
  value: string | number,
): MutableStyle {
  const sides = sidesOf[key];
  const allowsAuto = key.startsWith('margin');
  const words = `${value}`.split(/\s+/u).filter((word) => word !== '');
  const valid =
    words.length <= sides.length &&
    words.every((word) => isLength(word) || (allowsAuto && word === 'auto'));
  if (!valid) {
    return {};
  }
  const [first, second = first, third = first, fourth = second] = words;
  const lengths = [first, second, third, fourth];
  return Object.fromEntries(
    sides.map((side, index) => [side, toPoints(container, lengths[index])]),
  );
}
