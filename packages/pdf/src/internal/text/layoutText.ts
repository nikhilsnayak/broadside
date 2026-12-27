// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/textkit/src/layout/index.ts, packages/textkit/src/layout/splitParagraphs.ts

import type { TextProps } from '../../Pdf.ts';
import type { Fragment, TextLine } from './attributedString.ts';
import { breakNodes } from './breakNodes.ts';
import { finishLines } from './finishLines.ts';
import { itemize } from './itemize.ts';
import type { BreakableText } from './linebreak.ts';
import { type Container, placeLines } from './placeLines.ts';
import { shape } from './shape.ts';
import { type HyphenationOptions, splitSyllables } from './syllables.ts';

interface Options extends HyphenationOptions {
  readonly hyphenationPenalty: TextProps['hyphenationPenalty'];
}

function splitParagraphs(
  fragments: ReadonlyArray<Fragment>,
): ReadonlyArray<ReadonlyArray<Fragment>> {
  const paragraphs: Array<ReadonlyArray<Fragment>> = [];
  let paragraph: Array<Fragment> = [];
  for (const { string, attributes } of fragments) {
    for (const part of string.split(/(?<=\n)/u)) {
      paragraph.push({ string: part, attributes });
      if (part.endsWith('\n')) {
        paragraphs.push(paragraph);
        paragraph = [];
      }
    }
  }
  return paragraph.length === 0 ? paragraphs : [...paragraphs, paragraph];
}

export function shapeText(
  fragments: ReadonlyArray<Fragment>,
  options: Options,
): ReadonlyArray<BreakableText> {
  return splitParagraphs(fragments).map((paragraph) => {
    const { items, syllables } = splitSyllables(itemize(paragraph), options);
    const text = shape(items);
    const isJustified = text.runs[0]?.attributes.align === 'justify';
    const penalty = options.hyphenationPenalty || (isJustified ? 100 : 600);
    return {
      ...text,
      nodes: breakNodes(text, syllables, penalty),
      indent: text.runs[0]?.attributes.indent ?? 0,
    };
  });
}

export function layoutText(
  paragraphs: ReadonlyArray<BreakableText>,
  container: Container,
): ReadonlyArray<TextLine> {
  return placeLines(paragraphs, container).flatMap(finishLines);
}
