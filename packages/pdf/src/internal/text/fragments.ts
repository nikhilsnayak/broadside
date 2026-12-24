// Ported from react-pdf's layout (packages/layout/src/text: getAttributedString, transformText,
// ignoreChars, emoji) and its `capitalize` and `upperFirst` helpers (packages/fns), MIT
// License, Copyright (c) 2017-present Diego Muracciole, with the emoji pattern of
// emoji-regex-xs, MIT License, Copyright (c) 2024 Steven Levithan.

import type { FontStack } from '../font/fontLoader.ts';
import type { LoadedImage } from '../image/loadedImage.ts';
import { black } from '../style/color.ts';
import type { ResolvedStyle } from '../style/resolvedStyle.ts';
import type { Fragment } from './attributedString.ts';
import { coverFragments } from './fontCoverage.ts';
import { type Attributes, objectReplacement } from './run.ts';

export interface Inline {
  readonly _tag: 'Inline';
  readonly style: ResolvedStyle;
  readonly link: string | undefined;
  readonly children: ReadonlyArray<string | Inline | InlineAttachment>;
}

export interface InlineAttachment {
  readonly _tag: 'Attachment';
  readonly width: number | undefined;
  readonly height: number | undefined;
  readonly image: LoadedImage;
}

function transformText(text: string, transformation: string | undefined) {
  switch (transformation) {
    case 'uppercase':
      return text.toUpperCase();
    case 'lowercase':
      return text.toLowerCase();
    case 'capitalize':
      return text.replaceAll(/(^|\s)\S/gu, (letter) => letter.toUpperCase());
    case 'upperfirst':
      return text.charAt(0).toUpperCase() + text.slice(1);
    default:
      return text;
  }
}

const ignorable = /(?!\u00AD)[\u2028\u2029\p{Default_Ignorable_Code_Point}]/gu;

function ignoreChars(fragments: ReadonlyArray<Fragment>): ReadonlyArray<Fragment> {
  return fragments.map(({ string, attributes }) => ({
    attributes,
    string: string.replaceAll(ignorable, (char) =>
      attributes.font?.some((font) => font.hasGlyph(char.codePointAt(0) ?? 0)) ? char : '',
    ),
  }));
}

const sequence = String.raw`(?:\p{Emoji}\uFE0F\u20E3?|\p{Emoji_Modifier_Base}\p{Emoji_Modifier}?|\p{Emoji_Presentation})`;
const tags = String.raw`\u{E0061}-\u{E007A}`;
const emoji = new RegExp(
  String.raw`[\u{1F1E6}-\u{1F1FF}]{2}|\u{1F3F4}[${tags}]{2}[\u{E0030}-\u{E0039}${tags}]{1,3}\u{E007F}|${sequence}(?:\u200D${sequence})*`,
  'gu',
);

function splitEmojis(fragments: ReadonlyArray<Fragment>): ReadonlyArray<Fragment> {
  return fragments.flatMap((fragment) => {
    const parts: Array<Fragment> = [];
    let last = 0;
    for (const match of fragment.string.matchAll(emoji)) {
      const end = match.index + match[0].length;
      parts.push({ ...fragment, string: fragment.string.slice(last, end) });
      last = end;
    }
    if (last < fragment.string.length) {
      parts.push({ ...fragment, string: fragment.string.slice(last) });
    }
    return parts;
  });
}

function points(value: number | string | undefined) {
  return typeof value === 'number' ? value : undefined;
}

function decorated(decoration: string | undefined, line: string) {
  return (
    decoration === line ||
    decoration === 'underline line-through' ||
    decoration === 'line-through underline'
  );
}

function fragmentsOf(inline: Inline, fontStack: FontStack, level: number): ReadonlyArray<Fragment> {
  const { style } = inline;
  const color = style.color ?? black;
  const weight = style.fontWeight;
  const fontStyle = style.fontStyle;
  const fontSize = points(style.fontSize) ?? 18;
  const attributes: Attributes = {
    font: fontStack(style.fontFamily, weight, fontStyle),
    color,
    opacity: style.opacity,
    fontSize,
    lineHeight: points(style.lineHeight),
    verticalAlign: style.verticalAlign,
    backgroundColor: level === 0 ? null : style.backgroundColor,
    indent: points(style.textIndent),
    characterSpacing: points(style.letterSpacing),
    strikeStyle: style.textDecorationStyle,
    underlineStyle: style.textDecorationStyle,
    underline: decorated(style.textDecoration, 'underline'),
    strike: decorated(style.textDecoration, 'line-through'),
    strikeColor: style.textDecorationColor || color,
    underlineColor: style.textDecorationColor || color,
    link: inline.link,
    align: style.textAlign || 'left',
  };
  return inline.children.flatMap((child): ReadonlyArray<Fragment> => {
    if (typeof child === 'string') {
      return [{ string: transformText(child, style.textTransform), attributes }];
    }
    if (child._tag === 'Attachment') {
      return [
        {
          string: objectReplacement,
          attributes: {
            ...attributes,
            attachment: {
              width: child.width || fontSize,
              height: child.height || fontSize,
              image: child.image,
            },
          },
        },
      ];
    }
    return fragmentsOf(child, fontStack, level + 1);
  });
}

export function fragments(
  inline: Inline,
  fontStack: FontStack,
  missingCharacter: string | undefined,
): ReadonlyArray<Fragment> {
  return splitEmojis(
    ignoreChars(coverFragments(fragmentsOf(inline, fontStack, 0), missingCharacter)),
  );
}
