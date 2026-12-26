import type { Font } from '../font/font.ts';

const splitVowels = new WeakMap<Font, Map<string, string>>();

function splitVowel(vowel: string, font: Font) {
  const drawn = String.fromCodePoint(
    ...font.layout(vowel).glyphs.flatMap(({ codePoints }) => codePoints),
  ).replaceAll('\u{25CC}', '');
  return drawn.length > vowel.length ? drawn : vowel;
}

export function splitAsFont(text: string, font: Font) {
  const known = splitVowels.get(font) ?? new Map<string, string>();
  splitVowels.set(font, known);
  return text.replaceAll(/[\p{M}\u{E33}\u{EB3}]/gu, (vowel) => {
    const split = known.get(vowel) ?? splitVowel(vowel, font);
    known.set(vowel, split);
    return split;
  });
}
