// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/text/layoutText.ts, packages/layout/src/text/linesHeight.ts,
//   packages/layout/src/text/linesWidth.ts, packages/layout/src/text/measureText.ts

import { MeasureMode } from '#yoga';

import type { FontStack } from '../font/fontLoader.ts';
import type { Hyphenate } from '../hyphenation/hyphenate.ts';
import type { ResolvedStyle } from '../style/resolvedStyle.ts';
import type { TextLine } from '../text/attributedString.ts';
import type { Exclusion } from '../text/exclusion.ts';
import { alignFactor } from '../text/finishLines.ts';
import { type Inline, styledFragments } from '../text/fragments.ts';
import { layoutText } from '../text/layoutText.ts';
import { linesHeight } from '../text/placeLines.ts';
import type { Hyphenation, OutlineEntry } from '../tree/nodes.ts';

export interface Paragraph {
  readonly inline: Inline;
  readonly hyphenation: Hyphenation;
  readonly hyphenate: Hyphenate;
  readonly fontStack: FontStack;
  readonly missingCharacter: string | undefined;
  readonly bookmarks: ReadonlyArray<OutlineEntry>;
}

export interface Typeset {
  readonly paragraph: Paragraph;
  readonly lines: ReadonlyArray<TextLine>;
  readonly alignOffset: number;
}

export interface Measured {
  lines: ReadonlyArray<TextLine> | undefined;
  alignOffset: number;
}

function linesWidth(lines: ReadonlyArray<TextLine>) {
  return Math.max(0, ...lines.map((line) => line.xAdvance));
}

interface TextArea {
  readonly width: number;
  readonly height: number;
  readonly exclusions?: ReadonlyArray<Exclusion>;
}

export function typeset(
  style: ResolvedStyle,
  text: Paragraph,
  { width, height, exclusions = [] }: TextArea,
) {
  return layoutText(
    styledFragments(text.inline, text.fontStack, text.missingCharacter),
    {
      width,
      height: height || Infinity,
      maxLines: style.maxLines,
      truncate: style.textOverflow === 'ellipsis',
      exclusions,
    },
    {
      hyphenate: text.hyphenate,
      hyphens: style.hyphens,
      hyphenationCallback: text.hyphenation.hyphenationCallback,
      hyphenationPenalty: text.hyphenation.hyphenationPenalty,
    },
  );
}

export function measure(style: ResolvedStyle, text: Paragraph, measured: Measured) {
  return (width: number, widthMode: MeasureMode, height: number) => {
    if (widthMode === MeasureMode.Exactly) {
      measured.lines ??= typeset(style, text, { width, height });
      return { width, height: linesHeight(measured.lines) };
    }
    if (widthMode === MeasureMode.AtMost) {
      if (measured.lines === undefined) {
        measured.lines = typeset(style, text, { width, height });
        measured.alignOffset = (width - linesWidth(measured.lines)) * alignFactor(style.textAlign);
      }
      return {
        width: Math.min(width, linesWidth(measured.lines)),
        height: linesHeight(measured.lines),
      };
    }
    return { width: Number.NaN, height: Number.NaN };
  };
}
