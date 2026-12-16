// Ported from react-pdf's layout (packages/layout/src/text: getAttributedString, transformText,
// ignoreChars, emoji) and its `capitalize` and `upperFirst` helpers (packages/fns), MIT
// License, Copyright (c) 2017-present Diego Muracciole, with the emoji pattern of
// emoji-regex-xs, MIT License, Copyright (c) 2024 Steven Levithan.

import { black } from '../color.ts';
import type { ResolveFont } from '../font.ts';
import type { LoadedImage } from '../images.ts';
import type { Resolved } from '../style.ts';
import { objectReplacement } from './run.ts';
import type { Attributes } from './run.ts';
import type { Fragment } from './string.ts';

export interface Inline {
  readonly _tag: 'Inline';
  readonly style: Resolved;
  readonly link: string | undefined;
  readonly children: ReadonlyArray<string | Inline | InlineAttachment>;
}

export interface InlineAttachment {
  readonly _tag: 'Attachment';
  readonly width: number | undefined;
  readonly height: number | undefined;
  readonly image: LoadedImage;
}

const transformText = (text: string, transformation: string | undefined) => {
  switch (transformation) {
    case 'uppercase':
      return text.toUpperCase();
    case 'lowercase':
      return text.toLowerCase();
    case 'capitalize':
      return text.replace(/(^|\s)\S/g, (letter) => letter.toUpperCase());
    case 'upperfirst':
      return text.charAt(0).toUpperCase() + text.slice(1);
    default:
      return text;
  }
};

const ignorable = ['\u2028', '\u2029', '\u2060'];

const ignoreChars = (fragments: ReadonlyArray<Fragment>): ReadonlyArray<Fragment> =>
  fragments.map((fragment) => {
    const font = fragment.attributes.font?.[0];
    const subset = ignorable.filter((char) => !font?.hasGlyph(char.codePointAt(0) ?? 0));
    const pattern = new RegExp(subset.join('|'));
    return { ...fragment, string: fragment.string.replace(pattern, '') };
  });

const sequence = String.raw`(?:\p{Emoji}\uFE0F\u20E3?|\p{Emoji_Modifier_Base}\p{Emoji_Modifier}?|\p{Emoji_Presentation})`;
const tags = String.raw`\u{E0061}-\u{E007A}`;
const emoji = new RegExp(
  String.raw`[\u{1F1E6}-\u{1F1FF}]{2}|\u{1F3F4}[${tags}]{2}[\u{E0030}-\u{E0039}${tags}]{1,3}\u{E007F}|${sequence}(?:\u200D${sequence})*`,
  'gu',
);

const splitEmojis = (fragments: ReadonlyArray<Fragment>): ReadonlyArray<Fragment> =>
  fragments.flatMap((fragment) => {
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

const families = (family: Resolved['fontFamily']): ReadonlyArray<string> => [
  ...(family === undefined ? ['Helvetica'] : typeof family === 'string' ? [family] : family),
  'Helvetica',
];

const points = (value: number | string | undefined) =>
  typeof value === 'number' ? value : undefined;

const decorated = (decoration: string | undefined, line: string) =>
  decoration === line ||
  decoration === 'underline line-through' ||
  decoration === 'line-through underline';

const fragmentsOf = (
  inline: Inline,
  resolveFont: ResolveFont,
  level: number,
): ReadonlyArray<Fragment> => {
  const { style } = inline;
  const color = style.color ?? black;
  const weight = style.fontWeight;
  const fontStyle = style.fontStyle;
  const fontSize = points(style.fontSize) ?? 18;
  const attributes: Attributes = {
    font: families(style.fontFamily).map((family) => resolveFont(family, weight, fontStyle)),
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
  const fragments = inline.children.flatMap((child): ReadonlyArray<Fragment> => {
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
    return fragmentsOf(child, resolveFont, level + 1);
  });
  return splitEmojis(ignoreChars(fragments));
};

export const fragments = (inline: Inline, resolveFont: ResolveFont): ReadonlyArray<Fragment> =>
  fragmentsOf(inline, resolveFont, 0);
