// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/textkit/src/engines/fontSubstitution/index.ts,
//   packages/textkit/src/layout/preprocessRuns.ts

import type { Font } from '../font/font.ts';
import type { Fragment } from './attributedString.ts';
import { pickFont } from './fontFallback.ts';
import type { RunAttributes } from './run.ts';
import { scriptStarts } from './scripts.ts';

export interface Item {
  readonly string: string;
  readonly attributes: RunAttributes;
}

const joinable = /\P{M}\p{M}+|\p{Script=Hangul}+/gu;

function joinAsFont(text: string, font: Font) {
  if (text === text.normalize('NFC')) {
    return text;
  }
  const joined = String.fromCodePoint(
    ...font.layout(text).glyphs.flatMap(({ codePoints }) => codePoints),
  );
  return joined.normalize('NFD') === text.normalize('NFD') ? joined : text;
}

export function itemize(fragments: ReadonlyArray<Fragment>): ReadonlyArray<Item> {
  const paragraph = fragments.map(({ string }) => string).join('');
  const scripts = scriptStarts(paragraph);
  const items: Array<{ string: string; readonly attributes: RunAttributes }> = [];
  let last: Font | undefined;
  let index = 0;
  for (const { string, attributes: style } of fragments) {
    let script: string | undefined;
    let item: (typeof items)[number] | undefined;
    for (const character of string) {
      const codePoint = character.codePointAt(0) ?? 0;
      const font = pickFont({ codePoint, style, last, paragraph });
      if (item === undefined || font !== last || scripts.has(index)) {
        script = scripts.get(index) ?? script;
        item = {
          string: '',
          attributes: { ...style, font: font ?? style.fontStack[0], script },
        };
        items.push(item);
      }
      item.string += character;
      last = font;
      index += character.length;
    }
  }
  return items.map(({ string, attributes }) => ({
    string: string.replaceAll(joinable, (text) => joinAsFont(text, attributes.font)),
    attributes,
  }));
}
