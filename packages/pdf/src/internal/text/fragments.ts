// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/fns/src/capitalize.ts, packages/fns/src/upperFirst.ts,
//   packages/layout/src/text/emoji.ts, packages/layout/src/text/getAttributedString.ts,
//   packages/layout/src/text/ignoreChars.ts, packages/layout/src/text/transformText.ts,
//   packages/textkit/src/layout/applyDefaultStyles.ts
// - emoji-regex-xs: index.mjs

import type { FontStack } from '../font/fontLoader.ts';
import type { LoadedImage } from '../image/loadedImage.ts';
import { black } from '../style/color.ts';
import type { ResolvedStyle } from '../style/resolvedStyle.ts';
import type { Fragment } from './attributedString.ts';
import { coverFragments } from './fontFallback.ts';
import { type TextStyle, objectReplacementCode } from './run.ts';

export interface Inline {
  readonly _tag: 'Inline';
  readonly style: ResolvedStyle;
  readonly link: string | undefined;
  readonly children: ReadonlyArray<string | Inline | InlineAttachment>;
}

interface InlineAttachment {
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
      attributes.fontStack.some((font) => font.hasGlyph(char.codePointAt(0) ?? 0)) ? char : '',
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

function hasDecoration(decoration: string | undefined, line: 'underline' | 'line-through') {
  return (
    decoration === line ||
    decoration === 'underline line-through' ||
    decoration === 'line-through underline'
  );
}

function fragmentsOf(
  { style, link, children }: Inline,
  fontStack: FontStack,
  backgroundColor: ResolvedStyle['backgroundColor'],
): ReadonlyArray<Fragment> {
  const color = style.color ?? black;
  const fontSize = points(style.fontSize) ?? 18;
  const attributes: TextStyle = {
    align: style.textAlign || 'left',
    attachment: undefined,
    backgroundColor,
    characterSpacing: points(style.letterSpacing) || 0,
    color,
    decorationColor: style.textDecorationColor || color,
    decorationStyle: style.textDecorationStyle || 'solid',
    fontSize: fontSize || 12,
    fontStack: fontStack(style.fontFamily, style.fontWeight, style.fontStyle),
    indent: points(style.textIndent) || 0,
    lineHeight: points(style.lineHeight) || undefined,
    link,
    opacity: style.opacity,
    strike: hasDecoration(style.textDecoration, 'line-through'),
    underline: hasDecoration(style.textDecoration, 'underline'),
    verticalAlign: style.verticalAlign,
  };
  return children.flatMap((child): ReadonlyArray<Fragment> => {
    if (typeof child === 'string') {
      return [{ string: transformText(child, style.textTransform), attributes }];
    }
    if (child._tag === 'Inline') {
      return fragmentsOf(child, fontStack, child.style.backgroundColor);
    }
    const attachment = {
      width: child.width || fontSize,
      height: child.height || fontSize,
      image: child.image,
    };
    return [
      {
        string: String.fromCodePoint(objectReplacementCode),
        attributes: { ...attributes, attachment },
      },
    ];
  });
}

export function styledFragments(
  inline: Inline,
  fontStack: FontStack,
  missingCharacter: string | undefined,
): ReadonlyArray<Fragment> {
  const fragments = fragmentsOf(inline, fontStack, undefined);
  return splitEmojis(ignoreChars(coverFragments(fragments, missingCharacter)));
}
