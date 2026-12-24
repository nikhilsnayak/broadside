// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/hyphenate/src/index.ts,
//   packages/textkit/src/engines/wordHyphenation/index.ts

import { hyphenationLevels } from './patternTrie.ts';

export type Hyphenate = (word: string) => ReadonlyArray<string>;

function splitLetters(word: string): ReadonlyArray<string> {
  if (word.length < 5) {
    return [word];
  }
  const levels = hyphenationLevels(word);
  const parts: Array<string> = [];
  let start = 0;
  for (let index = 2; index < word.length - 1; index += 1) {
    if ((levels[index] ?? 0) % 2 === 1) {
      parts.push(word.slice(start, index));
      start = index;
    }
  }
  return [...parts, word.slice(start)];
}

const nonLetters = /((?:\s|[!-@[-`{-~–-‼])+)/u;

function splitWord(word: string): ReadonlyArray<string> {
  const parts = [''];
  for (const [index, chunk] of word.split(nonLetters).entries()) {
    const isLetters = index % 2 === 0;
    const [first = '', ...rest] = isLetters ? splitLetters(chunk) : [chunk];
    parts[parts.length - 1] += first;
    parts.push(...rest);
  }
  return parts;
}

const softHyphen = '\u{AD}';
const afterDash = /(?<=[^-]-)(?=[^-])/u;

export const splitAtDashes: Hyphenate = (word) => word.replaceAll(softHyphen, '').split(afterDash);

export function hyphenator(): Hyphenate {
  const cache = new Map<string, ReadonlyArray<string>>();
  const splitCached = (word: string): ReadonlyArray<string> => {
    const parts = cache.get(word) ?? splitWord(word);
    cache.set(word, parts);
    return parts;
  };
  return (word) =>
    word.includes(softHyphen)
      ? word.split(softHyphen).flatMap((part) => part.split(afterDash))
      : word.split(afterDash).flatMap(splitCached);
}
