// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/text/layoutText.ts, packages/layout/src/text/linesWidth.ts,
//   packages/layout/src/text/measureText.ts

import { Edge, type MeasureFunction, MeasureMode } from '#yoga';

import type { FontStack } from '../font/fontLoader.ts';
import type { Hyphenate } from '../hyphenation/hyphenate.ts';
import { hasAutoHeight, type ResolvedStyle } from '../style/resolvedStyle.ts';
import type { LineStart, TextLine } from '../text/attributedString.ts';
import type { Exclusion } from '../text/exclusion.ts';
import { type Inline, styledFragments } from '../text/fragments.ts';
import { layoutText, shapeText } from '../text/layoutText.ts';
import { type BreakableText, textFrom } from '../text/linebreak.ts';
import { linesHeight } from '../text/placeLines.ts';
import type { Hyphenation, OutlineEntry } from '../tree/nodes.ts';
import type { BuiltText } from './built.ts';
import { rounding } from './rounding.ts';
import type { StyledText } from './styled.ts';

export interface Paragraph {
  readonly inline: Inline;
  readonly hyphenation: Hyphenation;
  readonly hyphenate: Hyphenate;
  readonly fontStack: FontStack;
  readonly missingCharacter: string | undefined;
  readonly bookmarks: ReadonlyArray<OutlineEntry>;
  readonly from: { readonly whole: Paragraph; readonly start: LineStart } | undefined;
}

export type Part = 'whole' | 'rest';

export type TextPart = Part | 'ended';

export interface TypesetLines {
  readonly lines: ReadonlyArray<TextLine>;
  readonly top: number;
  readonly width: number;
  readonly limit: number;
  readonly minHeight: number;
  readonly besideFloats: boolean;
}

export interface Typeset extends TypesetLines {
  readonly paragraph: Paragraph;
}

export function paragraphLeft({ paragraph, lines }: Typeset): Paragraph {
  const start = lines[0]?.start;
  return start === undefined || (start.paragraph === 0 && start.offset === 0)
    ? paragraph
    : { ...paragraph, from: { whole: paragraph, start } };
}

export interface Measured {
  typeset: TypesetLines | undefined;
}

function linesWidth(lines: ReadonlyArray<TextLine>) {
  return Math.max(0, ...lines.map((line) => line.xAdvance));
}

interface TextArea {
  readonly width: number;
  readonly height: number;
  readonly exclusions?: ReadonlyArray<Exclusion>;
}

type Hyphens = ResolvedStyle['hyphens'];

const shapedBefore = new WeakMap<Paragraph, Map<Hyphens, ReadonlyArray<BreakableText>>>();

function shapeParagraph(text: Paragraph, hyphens: Hyphens): ReadonlyArray<BreakableText> {
  if (text.from !== undefined) {
    return textFrom(shaped(text.from.whole, hyphens), text.from.start);
  }
  return shapeText(styledFragments(text.inline, text.fontStack, text.missingCharacter), {
    hyphenate: text.hyphenate,
    hyphens,
    hyphenationCallback: text.hyphenation.hyphenationCallback,
    hyphenationPenalty: text.hyphenation.hyphenationPenalty,
  });
}

function shaped(text: Paragraph, hyphens: Hyphens): ReadonlyArray<BreakableText> {
  const known = shapedBefore.get(text) ?? new Map<Hyphens, ReadonlyArray<BreakableText>>();
  shapedBefore.set(text, known);
  const before = known.get(hyphens);
  if (before !== undefined) {
    return before;
  }
  const shapedNow = shapeParagraph(text, hyphens);
  known.set(hyphens, shapedNow);
  return shapedNow;
}

function typeset(
  style: ResolvedStyle,
  text: Paragraph,
  { width, height, exclusions = [] }: TextArea,
): ReadonlyArray<TextLine> {
  return layoutText(shaped(text, style.hyphens), {
    width,
    height: height || Infinity,
    maxLines: style.maxLines,
    truncate: style.textOverflow === 'ellipsis',
    exclusions,
  });
}

export function textHeight({ lines, top, minHeight }: TypesetLines) {
  return Math.max(minHeight, linesHeight(lines) - top);
}

export function heightLimit(style: ResolvedStyle, offered: number, spacing: () => number) {
  const { height, maxHeight } = style;
  if (hasAutoHeight(style) && maxHeight === undefined) {
    return Infinity;
  }
  const own = Math.min(...[height, maxHeight].filter((length) => typeof length === 'number'));
  return own === Infinity ? offered : Math.max(offered, own - spacing());
}

export function typesetBeside(
  style: ResolvedStyle,
  text: Paragraph,
  { minHeight, ...area }: TextArea & Pick<Typeset, 'minHeight'>,
): TypesetLines {
  const lines = typeset(style, text, area);
  return {
    lines,
    top: 0,
    width: linesWidth(lines),
    limit: area.width,
    minHeight,
    besideFloats: true,
  };
}

const typesetBefore = new WeakMap<Paragraph, Map<string, TypesetLines>>();

function typesetLines(style: ResolvedStyle, text: Paragraph, area: TextArea): TypesetLines {
  const known = typesetBefore.get(text) ?? new Map<string, TypesetLines>();
  typesetBefore.set(text, known);
  const key = [area.width, area.height, style.maxLines].join(' ');
  const before = known.get(key);
  if (before !== undefined) {
    return before;
  }
  const lines = typeset(style, text, area);
  const typesetNow = {
    lines,
    top: 0,
    width: linesWidth(lines),
    limit: area.width,
    minHeight: 0,
    besideFloats: false,
  };
  known.set(key, typesetNow);
  return typesetNow;
}

function isReusable(typeset: TypesetLines, width: number) {
  return typeset.besideFloats
    ? width >= Math.min(typeset.limit, typeset.width) - rounding
    : Math.abs(typeset.limit - width) < rounding ||
        (typeset.limit > width && typeset.width <= width + rounding);
}

export function typesetWithin(
  { style, paragraph, part }: StyledText,
  previous: TypesetLines | undefined,
  area: TextArea,
) {
  return previous !== undefined && (part !== 'whole' || isReusable(previous, area.width))
    ? previous
    : typesetLines(style, paragraph, area);
}

function naturalWidth({ style, paragraph }: StyledText) {
  return typesetLines(style, paragraph, { width: Infinity, height: Infinity }).width;
}

function verticalSpacing({ yogaNode }: BuiltText) {
  return [Edge.Top, Edge.Bottom].reduce(
    (total, edge) => total + yogaNode.getComputedPadding(edge) + yogaNode.getComputedBorder(edge),
    0,
  );
}

export function measure(built: BuiltText): MeasureFunction {
  const { node, measured } = built;
  return (availableWidth, widthMode, offered) => {
    const height = heightLimit(node.style, offered, () => verticalSpacing(built));
    const width = widthMode === MeasureMode.Undefined ? naturalWidth(node) : availableWidth;
    const typeset = typesetWithin(node, measured.typeset, { width, height });
    measured.typeset = typeset;
    const wanted = typeset.besideFloats ? naturalWidth(node) : typeset.width;
    return {
      width: widthMode === MeasureMode.Exactly ? width : Math.min(width, wanted),
      height: textHeight(typeset),
    };
  };
}
