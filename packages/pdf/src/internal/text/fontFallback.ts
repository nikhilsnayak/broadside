// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/textkit/src/engines/fontSubstitution/index.ts

import { CharacterError } from '../../PdfRender.ts';
import type { Font } from '../font/font.ts';
import type { Fragment } from './attributedString.ts';
import { type TextStyle, objectReplacementCode } from './run.ts';

const softHyphen = 0xad;

const control = /\p{Cc}/u;
const variationSelector = /[\u{180B}-\u{180D}\u{180F}\u{FE00}-\u{FE0F}\u{E0100}-\u{E01EF}]/u;
const ignorable = /[\u{2028}\u{2029}\p{Default_Ignorable_Code_Point}]/u;

function keepsFont(codePoint: number, last: Font | undefined) {
  return (
    codePoint === softHyphen ||
    (last !== undefined && variationSelector.test(String.fromCodePoint(codePoint)))
  );
}

function findFont(codePoint: number, stack: ReadonlyArray<Font>, last: Font | undefined) {
  return [...stack, last].find((font) => font?.hasGlyph(codePoint));
}

interface Character {
  readonly codePoint: number;
  readonly style: TextStyle;
  readonly last: Font | undefined;
  readonly paragraph: string;
}

export function pickFont({ codePoint, style, last, paragraph }: Character): Font | undefined {
  if (keepsFont(codePoint, last)) {
    return last;
  }
  const found = findFont(codePoint, style.fontStack, last);
  const character = String.fromCodePoint(codePoint);
  if (found === undefined && style.attachment === undefined && !control.test(character)) {
    throw new CharacterError({ character, text: paragraph.trim() });
  }
  return found ?? style.fontStack.at(-1);
}

type Coverage =
  | { readonly covered: false }
  | { readonly covered: true; readonly last: Font | undefined };

function cover(text: string, stack: ReadonlyArray<Font>, before: Font | undefined): Coverage {
  let last = before;
  for (const char of text) {
    const codePoint = char.codePointAt(0) ?? 0;
    if (char === '\n') {
      last = undefined;
    } else if (!keepsFont(codePoint, last)) {
      const font = findFont(codePoint, stack, last);
      if (font !== undefined) {
        last = font;
      } else if (control.test(char)) {
        last = stack.at(-1);
      } else if (!ignorable.test(char)) {
        return { covered: false };
      }
    }
  }
  return { covered: true, last };
}

let segmenter: Intl.Segmenter | undefined;

function graphemes(text: string) {
  segmenter ??= new Intl.Segmenter('en', { granularity: 'grapheme' });
  return Array.from(segmenter.segment(text), ({ segment }) => segment);
}

export function coverFragments(
  fragments: ReadonlyArray<Fragment>,
  replacement: string | undefined,
): ReadonlyArray<Fragment> {
  if (
    replacement === undefined &&
    fragments.every(({ string }) => string === string.normalize('NFC'))
  ) {
    return fragments;
  }
  let last: Font | undefined;
  const coverGrapheme = (grapheme: string, stack: ReadonlyArray<Font>) => {
    for (const candidate of [grapheme, grapheme.normalize('NFC')]) {
      const coverage = cover(candidate, stack, last);
      if (coverage.covered) {
        last = coverage.last;
        return candidate;
      }
    }
    const drawn = replacement ?? grapheme;
    const coverage = cover(drawn, stack, last);
    last = coverage.covered ? coverage.last : undefined;
    return drawn;
  };
  return fragments.map((fragment) => {
    const { fontStack, attachment } = fragment.attributes;
    if (attachment !== undefined) {
      last = findFont(objectReplacementCode, fontStack, last) ?? fontStack.at(-1);
      return fragment;
    }
    const string = graphemes(fragment.string)
      .map((grapheme) => coverGrapheme(grapheme, fontStack))
      .join('');
    return { ...fragment, string };
  });
}
