// Ported from react-pdf's layout (packages/layout/src: steps/resolvePageSizes,
// steps/resolveStyles, steps/resolvePagePaddings, steps/resolvePercentHeight,
// steps/resolveInheritance, steps/resolveDimensions, steps/resolvePercentRadius,
// steps/resolveOrigins, steps/resolveZIndex, yoga and node), MIT License, Copyright (c)
// 2017-present Diego Muracciole.

import { MeasureMode } from '#yoga';

import type { FontStack } from '../font/fontLoader.ts';
import type { Hyphenate } from '../hyphenation/hyphenate.ts';
import type { ResolvedStyle } from '../style/resolvedStyle.ts';
import { type TextLine, fromFragments } from '../text/attributedString.ts';
import type { Exclusion } from '../text/exclusion.ts';
import { type Inline, fragments } from '../text/fragments.ts';
import { layoutText } from '../text/layoutText.ts';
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

const alignFactors: Readonly<Record<string, number>> = { center: 0.5, right: 1 };

export interface Measured {
  lines: ReadonlyArray<TextLine> | undefined;
  alignOffset: number;
}

function linesWidth(lines: ReadonlyArray<TextLine>) {
  return Math.max(0, ...lines.map((line) => line.xAdvance));
}

function linesHeight(lines: ReadonlyArray<TextLine>) {
  return lines.reduce((total, line) => total + line.box.height, 0);
}

export function typeset(
  style: ResolvedStyle,
  text: Paragraph,
  width: number,
  height: number,
  exclusions: ReadonlyArray<Exclusion> = [],
) {
  return layoutText(
    fromFragments(fragments(text.inline, text.fontStack, text.missingCharacter)),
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
      measured.lines ??= typeset(style, text, width, height);
      return { width, height: linesHeight(measured.lines) };
    }
    if (widthMode === MeasureMode.AtMost) {
      if (measured.lines === undefined) {
        measured.lines = typeset(style, text, width, height);
        measured.alignOffset =
          (width - linesWidth(measured.lines)) * (alignFactors[style.textAlign ?? ''] || 0);
      }
      return {
        width: Math.min(width, linesWidth(measured.lines)),
        height: linesHeight(measured.lines),
      };
    }
    return { width: Number.NaN, height: Number.NaN };
  };
}
