// Ported from react-pdf's hyphenation (packages/hyphenate/src/index.ts) and textkit's word
// hyphenation engine (packages/textkit/src/engines/wordHyphenation), MIT License, Copyright (c)
// 2017-present Diego Muracciole.

import { patterns } from './patterns.ts';

interface Pattern {
  readonly levels: ReadonlyArray<number>;
  readonly anchorStart: boolean;
  readonly anchorEnd: boolean;
  readonly length: number;
}

interface Trie {
  readonly children: Map<number, Trie>;
  readonly plain: Array<Pattern>;
  readonly anchored: Array<Pattern>;
}

const node = (): Trie => ({ children: new Map(), plain: [], anchored: [] });

const insert = (root: Trie, source: string) => {
  const levels: Array<number> = [];
  let text = '';
  let anchorStart = false;
  let anchorEnd = false;
  let afterLevel = false;
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index] ?? '';
    if (char === '.') {
      if (index === 0) {
        anchorStart = true;
      } else {
        anchorEnd = true;
      }
      afterLevel = false;
    } else if (char >= '0' && char <= '9') {
      levels.push(Number(char));
      afterLevel = true;
    } else {
      if (!afterLevel) {
        levels.push(0);
      }
      text += char;
      afterLevel = false;
    }
  }
  if (text === '') {
    return;
  }
  let current = root;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    let child = current.children.get(code);
    if (child === undefined) {
      child = node();
      current.children.set(code, child);
    }
    current = child;
  }
  const entry = { levels, anchorStart, anchorEnd, length: text.length };
  (anchorStart || anchorEnd ? current.anchored : current.plain).push(entry);
};

const trie = (() => {
  let built: Trie | undefined;
  return () => {
    if (built === undefined) {
      built = node();
      for (const pattern of patterns) {
        insert(built, pattern);
      }
    }
    return built;
  };
})();

const nonLetter = /\s|[!-@[-`{-~–-‼]/;

const raise = (levels: Uint8Array, at: number, pattern: Pattern) => {
  for (const [offset, level] of pattern.levels.entries()) {
    if (level > (levels[at + offset] ?? 0)) {
      levels[at + offset] = level;
    }
  }
};

const splitWord = (word: string): ReadonlyArray<string> => {
  const length = word.length;
  if (length < 5) {
    return [word];
  }
  const lowered = word.toLocaleLowerCase();
  const levels = new Uint8Array(length + 1);
  const root = trie();
  for (let start = 0; start < length; start += 1) {
    let current = root;
    for (let end = start; end < length; end += 1) {
      const child = current.children.get(lowered.charCodeAt(end));
      if (child === undefined) {
        break;
      }
      current = child;
      for (const pattern of current.plain) {
        raise(levels, start, pattern);
      }
      for (const pattern of current.anchored) {
        if (pattern.anchorStart && start !== 0) {
          continue;
        }
        if (pattern.anchorEnd && start + pattern.length !== length) {
          continue;
        }
        raise(levels, start, pattern);
      }
    }
  }
  levels[0] = 0;
  levels[1] = 0;
  levels[length] = 0;
  levels[length - 1] = 0;
  const parts: Array<string> = [];
  let from = 0;
  for (let index = 1; index <= length; index += 1) {
    if ((levels[index] ?? 0) % 2 !== 0) {
      parts.push(word.slice(from, index));
      from = index;
    }
  }
  parts.push(word.slice(from));
  return parts;
};

const splitToken = (token: string): ReadonlyArray<string> => {
  if (!nonLetter.test(token)) {
    return splitWord(token);
  }
  const parts = [''];
  let index = 0;
  while (index < token.length) {
    const letter = !nonLetter.test(token[index] ?? '');
    let end = index + 1;
    while (end < token.length && !nonLetter.test(token[end] ?? '') === letter) {
      end += 1;
    }
    const chunk = token.slice(index, end);
    if (letter) {
      const [first = '', ...more] = splitWord(chunk);
      parts[parts.length - 1] += first;
      parts.push(...more);
    } else {
      parts[parts.length - 1] += chunk;
    }
    index = end;
  }
  return parts;
};

const softHyphen = '\u00ad';
const afterDash = /(?<=[^-]-)(?=[^-])/;

export type Hyphenate = (word: string) => ReadonlyArray<string>;

export const splitAtDashes: Hyphenate = (word) => word.replaceAll(softHyphen, '').split(afterDash);

export const hyphenator = (): Hyphenate => {
  const cache = new Map<string, ReadonlyArray<string>>();
  const syllables = (word: string): ReadonlyArray<string> => {
    let parts = cache.get(word);
    if (parts === undefined) {
      parts = splitToken(word);
      cache.set(word, parts);
    }
    return parts;
  };
  return (word) => {
    if (word.includes(softHyphen)) {
      return word.split(softHyphen).flatMap((part) => part.split(afterDash));
    }
    if (!afterDash.test(word)) {
      return syllables(word);
    }
    return word.split(afterDash).flatMap((part) => syllables(part));
  };
};
