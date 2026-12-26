// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/textkit/src/layout/wrapWords.ts

import type { Style, TextProps } from '../../Pdf.ts';
import type { Font } from '../font/font.ts';
import { type Hyphenate, splitAtDashes } from '../hyphenation/hyphenate.ts';
import type { Item } from './itemize.ts';

export interface Syllable {
  readonly string: string;
  readonly hyphen: '-' | null;
}

export interface HyphenationOptions {
  readonly hyphenate: Hyphenate;
  readonly hyphens: Style['hyphens'];
  readonly hyphenationCallback: TextProps['hyphenationCallback'];
}

const ideographicScripts = ['Han', 'Hiragana', 'Katakana', 'Bopomofo'];
const ideograph = ideographicScripts.map((script) => `\\p{sc=${script}}`).join('');
const ideographSegment = new RegExp(
  `[^${ideograph}]*[${ideograph}][^${ideograph}]*|[^${ideograph}]+`,
  'gu',
);

const hasIdeograph = new RegExp(`[${ideograph}]`, 'u');

function splitIdeographs(word: string): ReadonlyArray<string> {
  return word.match(ideographSegment) ?? [];
}

function isIdeographic({ string, attributes }: Item) {
  return ideographicScripts.includes(attributes.script ?? '') || hasIdeograph.test(string);
}

function usesFallbackFont({ attributes }: Item) {
  return attributes.font !== attributes.fontStack[0];
}

function isAttachment({ attributes }: Item) {
  return attributes.attachment !== undefined;
}

function isBlank({ string }: Syllable) {
  return string.trim() === '';
}

function keepsWordsWhole({ hyphens, hyphenationCallback }: HyphenationOptions) {
  return hyphens === 'none' && hyphenationCallback === undefined;
}

function splitWord(word: string, item: Item, options: HyphenationOptions): ReadonlyArray<Syllable> {
  const whole = keepsWordsWhole(options);
  const ideographic = isIdeographic(item);
  const splitText = whole ? splitAtDashes : options.hyphenate;
  const split = ideographic ? splitIdeographs : splitText;
  const splitWithCallback = options.hyphenationCallback ?? split;
  const defaultHyphen = whole || ideographic ? null : '-';

  const syllables = splitWithCallback(word, split).map((part): Syllable => {
    const { string, hyphen = string.endsWith('-') ? null : defaultHyphen } =
      typeof part === 'string' ? { string: part } : part;
    return {
      string: string.replaceAll('\u{AD}', ''),
      hyphen: string.trim() === '' ? null : hyphen,
    };
  });
  return whole ? syllables.filter(({ string }) => string !== '') : syllables;
}

function continuesWord(neighbours: ReadonlyArray<Item>, options: HyphenationOptions) {
  return (
    !neighbours.some(isIdeographic) &&
    (neighbours.some(usesFallbackFont) ||
      (keepsWordsWhole(options) && !neighbours.some(isAttachment)))
  );
}

function joinSyllables(
  before: Syllable,
  after: Syllable,
  options: HyphenationOptions,
): ReadonlyArray<Syllable> {
  const string = before.string + after.string;
  return keepsWordsWhole(options)
    ? splitAtDashes(string).map((part) => ({ string: part, hyphen: null }))
    : [{ string, hyphen: after.hyphen }];
}

const marksWithSaraAm = /\p{M}*[\u{E33}\u{EB3}]/gu;

function orderSaraAmAsDrawn(text: string, font: Font) {
  return text.replaceAll(marksWithSaraAm, (stored) =>
    String.fromCodePoint(...font.layout(stored).glyphs.flatMap(({ codePoints }) => codePoints)),
  );
}

export function splitSyllables(items: ReadonlyArray<Item>, options: HyphenationOptions) {
  const syllables: Array<Syllable> = [];
  const itemsWithoutSoftHyphens = items.map((item, index): Item => {
    const continuesPrevious = continuesWord([items[index - 1] ?? item, item], options);
    const { font } = item.attributes;
    let string = '';
    for (const word of item.string.split(/( +)/u).filter(Boolean)) {
      const words = splitWord(word, item, options);
      const parts = words.map((part) => ({
        ...part,
        string: orderSaraAmAsDrawn(part.string, font),
      }));
      const [first, ...rest] = parts;
      const last = syllables.at(-1);
      const isFirstText = string === '' && first && last && !isBlank(first) && !isBlank(last);
      if (continuesPrevious && isFirstText) {
        syllables.splice(-1, 1, ...joinSyllables(last, first, options), ...rest);
      } else {
        syllables.push(...parts);
      }
      string += words.map((part) => part.string).join('');
    }
    return { ...item, string: orderSaraAmAsDrawn(string, font) };
  });
  return { items: itemsWithoutSoftHyphens, syllables };
}
