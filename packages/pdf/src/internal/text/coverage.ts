// Ported in part from react-pdf's textkit (packages/textkit/src/engines/fontSubstitution), MIT
// License, Copyright (c) 2017-present Diego Muracciole.

import type { Font } from '../font.ts';
import type { Fragment } from './string.ts';

export const control = /\p{Cc}/u;

const ignorable = /[\u{2028}\u{2029}\p{Default_Ignorable_Code_Point}]/u;

export const keepsFont = (codePoint: number, last: Font | undefined): boolean =>
  codePoint === 0xad ||
  (last !== undefined &&
    ((codePoint >= 0x180b && codePoint <= 0x180d) ||
      codePoint === 0x180f ||
      (codePoint >= 0xfe00 && codePoint <= 0xfe0f) ||
      (codePoint >= 0xe0100 && codePoint <= 0xe01ef)));

export const findFont = (
  codePoint: number,
  stack: ReadonlyArray<Font>,
  last: Font | undefined,
): Font | undefined => [...stack, last].find((font) => font?.hasGlyph(codePoint));

const cover = (
  text: string,
  stack: ReadonlyArray<Font>,
  before: Font | undefined,
): { readonly last: Font | undefined } | undefined => {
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
        return undefined;
      }
    }
  }
  return { last };
};

let segmenter: Intl.Segmenter | undefined;

const graphemes = (text: string) => {
  segmenter ??= new Intl.Segmenter('en', { granularity: 'grapheme' });
  return segmenter.segment(text);
};

export const coverFragments = (
  fragments: ReadonlyArray<Fragment>,
  replacement: string | undefined,
): ReadonlyArray<Fragment> => {
  if (
    replacement === undefined &&
    fragments.every(({ string }) => string === string.normalize('NFC'))
  ) {
    return fragments;
  }
  let last: Font | undefined;
  return fragments.map((fragment) => {
    const { font: stack = [], attachment } = fragment.attributes;
    if (attachment) {
      last = findFont(0xfffc, stack, last) ?? stack.at(-1);
      return fragment;
    }
    const string = Array.from(graphemes(fragment.string), ({ segment }) => {
      for (const candidate of [segment, segment.normalize('NFC')]) {
        const covered = cover(candidate, stack, last);
        if (covered !== undefined) {
          last = covered.last;
          return candidate;
        }
      }
      const drawn = replacement ?? segment;
      last = cover(drawn, stack, last)?.last;
      return drawn;
    }).join('');
    return { ...fragment, string };
  });
};
