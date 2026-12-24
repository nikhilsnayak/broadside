// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/hyphenate/src/index.ts

import { patterns } from './patterns.ts';

interface Pattern {
  readonly levels: ReadonlyArray<number>;
  readonly startsWord: boolean;
  readonly endsWord: boolean;
}

interface Trie {
  readonly children: Map<string, Trie>;
  readonly patterns: Array<Pattern>;
}

function emptyTrie(): Trie {
  return { children: new Map(), patterns: [] };
}

function insert(root: Trie, source: string) {
  let trie = root;
  for (const letter of source.replaceAll(/[.\d]/gu, '')) {
    const child = trie.children.get(letter) ?? emptyTrie();
    trie.children.set(letter, child);
    trie = child;
  }
  trie.patterns.push({
    levels: source.replaceAll('.', '').split(/\D/u).map(Number),
    startsWord: source.startsWith('.'),
    endsWord: source.endsWith('.'),
  });
}

let builtTrie: Trie | undefined;

function patternTrie() {
  if (builtTrie === undefined) {
    builtTrie = emptyTrie();
    for (const pattern of patterns) {
      insert(builtTrie, pattern);
    }
  }
  return builtTrie;
}

function raise(levels: Uint8Array, start: number, pattern: Pattern) {
  for (const [offset, level] of pattern.levels.entries()) {
    levels[start + offset] = Math.max(level, levels[start + offset] ?? 0);
  }
}

export function hyphenationLevels(word: string): Uint8Array {
  const levels = new Uint8Array(word.length + 1);
  const letters = word.toLocaleLowerCase();
  const root = patternTrie();
  for (let start = 0; start < word.length; start += 1) {
    let trie: Trie | undefined = root;
    for (let end = start; end < word.length; end += 1) {
      trie = trie.children.get(letters[end] ?? '');
      if (trie === undefined) {
        break;
      }
      for (const pattern of trie.patterns) {
        const startMatches = !pattern.startsWord || start === 0;
        const endMatches = !pattern.endsWord || end === word.length - 1;
        if (startMatches && endMatches) {
          raise(levels, start, pattern);
        }
      }
    }
  }
  return levels;
}
