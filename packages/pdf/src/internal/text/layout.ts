// Ported from react-pdf's textkit (packages/textkit/src: layout, engines/fontSubstitution,
// engines/textDecoration, paragraph), MIT License, Copyright (c) 2017-present Diego Muracciole.

import type { Style, TextProps } from '../../Pdf.ts';
import { CharacterError } from '../../PdfRender.ts';
import { black } from '../color.ts';
import type { Font, Position } from '../font.ts';
import { splitAtDashes } from '../hyphenation/hyphenate.ts';
import type { Hyphenate } from '../hyphenation/hyphenate.ts';
import { control, findFont, keepsFont } from './coverage.ts';
import { lineRects } from './exclusion.ts';
import type { Exclusion } from './exclusion.ts';
import { justify } from './justify.ts';
import { linebreak } from './linebreak.ts';
import * as Run from './run.ts';
import { itemize } from './script.ts';
import * as AttributedString from './string.ts';

type Paragraph = AttributedString.AttributedString;
type Placed = AttributedString.Placed;
type Overflowed = AttributedString.Overflowed;
type TextLine = AttributedString.TextLine;

export interface Container {
  readonly width: number;
  readonly height: number;
  readonly maxLines?: number | undefined;
  readonly truncate: boolean;
  readonly exclusions: ReadonlyArray<Exclusion>;
}

export interface Options {
  readonly hyphenate: Hyphenate;
  readonly hyphens?: Style['hyphens'];
  readonly hyphenationCallback?: TextProps['hyphenationCallback'];
  readonly hyphenationPenalty?: TextProps['hyphenationPenalty'];
}

function withDefaults(a: Run.Attributes): Run.Attributes {
  return {
    align: a.align || 'left',
    attachment: a.attachment || null,
    alignLastLine: a.alignLastLine || (a.align === 'justify' ? 'left' : a.align || 'left'),
    backgroundColor: a.backgroundColor || null,
    characterSpacing: a.characterSpacing || 0,
    color: a.color || black,
    font: a.font || [],
    fontSize: a.fontSize || 12,
    indent: a.indent || 0,
    lineHeight: a.lineHeight || null,
    link: a.link || undefined,
    opacity: a.opacity,
    script: a.script || null,
    strike: a.strike || false,
    strikeColor: a.strikeColor || a.color || black,
    strikeStyle: a.strikeStyle || 'solid',
    underline: a.underline || false,
    underlineColor: a.underlineColor || a.color || black,
    underlineStyle: a.underlineStyle || 'solid',
    verticalAlign: a.verticalAlign || null,
    yOffset: a.yOffset || 0,
  };
}

function splitParagraphs(target: Paragraph): ReadonlyArray<Paragraph> {
  const paragraphs: Array<Paragraph> = [];
  let start = 0;
  let breakpoint = target.string.indexOf('\n') + 1;
  while (breakpoint > 0) {
    paragraphs.push(AttributedString.slice(start, breakpoint, target));
    start = breakpoint;
    breakpoint = target.string.indexOf('\n', breakpoint) + 1;
  }
  if (start === 0) {
    paragraphs.push(target);
  } else if (start < target.string.length) {
    paragraphs.push(AttributedString.slice(start, AttributedString.length(target), target));
  }
  return paragraphs;
}

function pickFont(
  codePoint: number,
  { font: stack = [], attachment }: Run.Attributes,
  last: Font | undefined,
  text: string,
): Font | undefined {
  if (keepsFont(codePoint, last)) {
    return last;
  }
  const found = findFont(codePoint, stack, last);
  const character = String.fromCodePoint(codePoint);
  if (found === undefined && !attachment && !control.test(character)) {
    throw new CharacterError({ character, text: text.trim() });
  }
  return found ?? stack.at(-1);
}

function substituteFonts({ string, runs }: Paragraph): ReadonlyArray<Run.Run> {
  const result: Array<Run.Run> = [];
  let lastFont: Font | undefined;
  let lastSize: number | undefined;
  let lastIndex = 0;
  let index = 0;
  for (const target of runs) {
    if (string.length === 0) {
      result.push(Run.run(0, 0, { font: target.attributes.font }));
      break;
    }
    const chars = string.slice(target.start, target.end);
    let at = 0;
    while (at < chars.length) {
      const codePoint = chars.codePointAt(at) ?? 0;
      const width = codePoint > 0xffff ? 2 : 1;
      const font = pickFont(codePoint, target.attributes, lastFont, string);
      const size = target.attributes.fontSize || 12;
      if (at === 0 || font !== lastFont || size !== lastSize) {
        if (lastFont !== undefined) {
          result.push(
            Run.run(lastIndex, index, {
              font: [lastFont],
              scale: (lastSize ?? 12) / lastFont.unitsPerEm,
            }),
          );
        }
        lastFont = font;
        lastSize = size;
        lastIndex = index;
      }
      at += width;
      index += width;
    }
  }
  if (lastIndex < string.length && lastFont !== undefined) {
    const size = runs.at(-1)?.attributes.fontSize || 12;
    result.push(
      Run.run(lastIndex, string.length, {
        font: [lastFont],
        scale: size / lastFont.unitsPerEm,
      }),
    );
  }
  return result;
}

function preprocessRuns(target: Paragraph): Paragraph {
  const { string } = target;
  const scripts = string === '' ? [] : itemize(string);
  const fonts = substituteFonts(target);
  return {
    string,
    runs: Run.flatten([
      ...target.runs,
      ...scripts.map(({ start, end, script }) => Run.run(start, end, { script })),
      ...fonts,
    ]),
  };
}

const unhyphenatedScripts = ['Han', 'Hiragana', 'Katakana', 'Bopomofo'];
const ideograph = unhyphenatedScripts.map((script) => `\\p{sc=${script}}`).join('');
const ideographSegment = new RegExp(
  `[^${ideograph}]*[${ideograph}][^${ideograph}]*|[^${ideograph}]+`,
  'gu',
);

function splitIdeographs(word: string): ReadonlyArray<string> {
  return word.match(ideographSegment) ?? [];
}

function hyphenOf(
  text: string,
  hyphen: '-' | null | undefined,
  defaultHyphen: '-' | null,
): '-' | null {
  if (text.trim() === '') {
    return null;
  }
  if (hyphen === undefined) {
    return text.endsWith('-') ? null : defaultHyphen;
  }
  return hyphen === null ? null : '-';
}

function isUnhyphenated(run: Run.Run | undefined) {
  return unhyphenatedScripts.includes(run?.attributes.script ?? '');
}

function usesFallback(run: Run.Run, source: Paragraph) {
  const styled = source.runs[Run.runIndexAt(run.start, source.runs)];
  return styled !== undefined && Run.fontOf(run) !== Run.fontOf(styled);
}

function continuesWord(
  last: AttributedString.Syllable,
  first: AttributedString.Syllable,
  around: ReadonlyArray<Run.Run | undefined>,
  source: Paragraph,
  whole: boolean,
) {
  return (
    last.string.trim() !== '' &&
    first.string.trim() !== '' &&
    !around.some(isUnhyphenated) &&
    (around.some((run) => run !== undefined && usesFallback(run, source)) ||
      (whole && !around.some((run) => run?.attributes.attachment)))
  );
}

function wrapWords(options: Options, source: Paragraph) {
  return (target: Paragraph): Paragraph => {
    const syllables: Array<AttributedString.Syllable> = [];
    const fragments: Array<Run.Run & { readonly string: string }> = [];
    let offset = 0;
    const whole = options.hyphens === 'none' && options.hyphenationCallback === undefined;
    for (const [index, run] of target.runs.entries()) {
      const unhyphenated = isUnhyphenated(run);
      const fallback = unhyphenated ? splitIdeographs : options.hyphenate;
      const hyphenate =
        options.hyphenationCallback ?? (whole && !unhyphenated ? splitAtDashes : fallback);
      const defaultHyphen = unhyphenated || whole ? null : '-';
      const words = target.string
        .slice(run.start, run.end)
        .split(/([ ]+)/g)
        .filter(Boolean);
      let string = '';
      for (const word of words) {
        const split = hyphenate(word, fallback).map((part): AttributedString.Syllable => {
          const { string: text, hyphen } = typeof part === 'string' ? { string: part } : part;
          return {
            string: text.replaceAll('\u00ad', ''),
            hyphen: hyphenOf(text, hyphen, defaultHyphen),
          };
        });
        const parts = whole ? split.filter((part) => part.string !== '') : split;
        const [first, ...rest] = parts;
        const last = syllables.at(-1);
        if (
          string === '' &&
          first &&
          last &&
          continuesWord(last, first, [target.runs[index - 1], run], source, whole)
        ) {
          const joint = last.string + first.string;
          const joined = whole
            ? splitAtDashes(joint).map((part) => ({ string: part, hyphen: null }))
            : [{ ...first, string: joint }];
          syllables.splice(-1, 1, ...joined, ...rest);
        } else {
          syllables.push(...parts);
        }
        string += parts.map((part) => part.string).join('');
      }
      const runOffset = run.end - run.start - string.length;
      fragments.push({
        ...run,
        start: run.start - offset,
        end: run.end - offset - runOffset,
        string,
      });
      offset += runOffset;
    }
    let position = 0;
    const runs = fragments.map(({ string, ...fragment }) => {
      const start = position;
      position += string.length;
      return { ...fragment, start, end: position };
    });
    return { string: fragments.map(({ string }) => string).join(''), runs, syllables };
  };
}

function generateGlyphs(target: Paragraph): Paragraph {
  return {
    ...target,
    runs: target.runs.map((run) => {
      const font = Run.fontOf(run);
      if (run.attributes.font === undefined || font === undefined) {
        return { ...run, glyphs: [], stringIndices: [], glyphIndices: [], positions: [] };
      }
      const { glyphs, positions } = font.layout(target.string.slice(run.start, run.end));
      const runScale = Run.scale(run);
      const spacing = run.attributes.characterSpacing || 0;
      const unit = 1000 / font.unitsPerEm;
      const yOffset =
        run.attributes.verticalAlign === 'sub'
          ? -0.2
          : run.attributes.verticalAlign === 'super'
            ? 0.4
            : run.attributes.yOffset || 0;
      return {
        ...run,
        attributes:
          run.attributes.verticalAlign === 'sub' || run.attributes.verticalAlign === 'super'
            ? { ...run.attributes, yOffset }
            : run.attributes,
        glyphs,
        stringIndices: Run.resolveStringIndices(glyphs),
        glyphIndices: Run.resolveGlyphIndices(glyphs),
        positions: positions.map((position, index): Position => ({
          xAdvance:
            position.xAdvance * runScale + (Run.isMarkGlyph(glyphs[index + 1]) ? 0 : spacing),
          yAdvance: position.yAdvance * runScale,
          xOffset: position.xOffset * unit,
          yOffset: position.yOffset * unit + yOffset * 1000,
          advanceWidth: position.advanceWidth,
        })),
      };
    }),
  };
}

function resolveAttachments(target: Paragraph): Paragraph {
  return {
    ...target,
    runs: target.runs.map((run) => {
      const { attachment } = run.attributes;
      if (!attachment) {
        return run;
      }
      return {
        ...run,
        positions: run.positions.map((position, index) =>
          attachment.width && run.glyphs[index]?.codePoints.includes(Run.objectReplacementCode)
            ? { ...position, xAdvance: attachment.width }
            : position,
        ),
      };
    }),
  };
}

function processParagraph(options: Options) {
  return (paragraph: Paragraph) =>
    resolveAttachments(generateGlyphs(wrapWords(options, paragraph)(preprocessRuns(paragraph))));
}

interface Area extends AttributedString.Rect {
  readonly exclusions: ReadonlyArray<Exclusion>;
}

function layoutParagraph(
  area: Area,
  paragraph: Paragraph,
  options: Options,
): ReadonlyArray<Placed> {
  const indent = paragraph.runs[0]?.attributes.indent || 0;
  const { exclusions, ...bounds } = area;
  const rects = [...lineRects(bounds, exclusions, AttributedString.height(paragraph))];
  const widths = rects.map((rect) => rect.width);
  if (widths.length === 1) {
    widths.unshift((widths[0] ?? 0) - indent);
  } else {
    widths[0] = (widths[0] ?? 0) - indent;
  }
  const lines = linebreak(paragraph, widths, options.hyphenationPenalty);
  let rect = rects.shift() ?? bounds;
  let y = rect.y;
  return lines.map((line, index) => {
    const lineIndent = index === 0 ? indent : 0;
    const first = line.runs[0];
    const lineHeight = first === undefined ? Number.NaN : (first.attributes.lineHeight ?? 0);
    const height = Math.max(AttributedString.height(line), lineHeight);
    if (y + height > rect.y + rect.height && rects.length > 0) {
      rect = rects.shift() ?? rect;
      y = rect.y;
    }
    const box = { x: rect.x + lineIndent, y, width: rect.width - lineIndent, height };
    y += height;
    return { string: line.string, runs: line.runs, box };
  });
}

function blockHeight(lines: ReadonlyArray<Placed>) {
  return lines.reduce((total, line) => total + line.box.height, 0);
}

function truncate(lines: ReadonlyArray<Placed>): ReadonlyArray<Placed> {
  const last = lines.at(-1);
  if (last === undefined) {
    return lines;
  }
  const trimmed = AttributedString.trim(last);
  const font = trimmed.runs.at(-1)?.attributes.font?.[0];
  if (font === undefined) {
    return lines;
  }
  const glyph = font.glyph(font.code(0x2026));
  return [...lines.slice(0, -1), AttributedString.appendGlyph(glyph, trimmed)];
}

function sliceAtHeight(height: number, lines: ReadonlyArray<Placed>) {
  const result: Array<Placed> = [];
  let total = 0;
  for (const line of lines) {
    total += line.box.height;
    if (!(total < height)) {
      break;
    }
    result.push(line);
  }
  return result;
}

function typeset(
  container: Container,
  paragraphs: ReadonlyArray<Paragraph>,
  options: Options,
): ReadonlyArray<ReadonlyArray<Placed>> {
  const result: Array<ReadonlyArray<Placed>> = [];
  let remaining = container.maxLines ?? Infinity;
  let area: Area = {
    x: 0,
    y: 0,
    width: container.width,
    height: container.height,
    exclusions: container.exclusions,
  };
  for (const paragraph of paragraphs) {
    if (remaining <= 0) {
      break;
    }
    const lines = layoutParagraph(area, paragraph, options);
    const sliced = lines.slice(0, remaining);
    const height = blockHeight(sliced);
    const shouldTruncate = container.truncate && lines.length !== sliced.length;
    remaining -= sliced.length;
    if (area.height >= height) {
      result.push(shouldTruncate ? truncate(sliced) : sliced);
      area = { ...area, y: area.y + height, height: area.height - height };
    } else {
      result.push(truncate(sliceAtHeight(area.height, sliced)));
      break;
    }
  }
  return result;
}

const alignments: Readonly<Record<string, number>> = { center: 0.5, right: 1 };

function adjustOverflow(line: Placed): Overflowed {
  const overflowLeft = AttributedString.leadingOffset(line);
  const overflowRight = AttributedString.trailingOffset(line);
  const { box } = line;
  return {
    ...line,
    box: { ...box, x: box.x - overflowLeft, width: box.width + overflowLeft + overflowRight },
    overflowLeft,
    overflowRight,
  };
}

function align(line: Overflowed, alignment: string | undefined): Overflowed {
  const width = AttributedString.advanceWidth(line);
  const factor = alignments[alignment ?? ''] || 0;
  const { box } = line;
  const aligned = { ...line, box: { ...box, x: box.x + Math.max(0, box.width - width) * factor } };
  return alignment === 'justify' || width > box.width
    ? { ...aligned, runs: justify(aligned) }
    : aligned;
}

function decorationLines(line: Overflowed): ReadonlyArray<AttributedString.DecorationLine> {
  let x = line.overflowLeft;
  const maxX = AttributedString.advanceWidth(line) - line.overflowRight;
  const lines: Array<AttributedString.DecorationLine> = [];
  for (const run of line.runs) {
    const width = Math.min(maxX - x, Run.advanceWidth(run));
    const thickness = Math.max(0.5, Math.floor((run.attributes.fontSize ?? Number.NaN) / 12));
    if (run.attributes.underline) {
      lines.push({
        rect: { x, y: AttributedString.ascent(line) + thickness * 2, width, height: thickness },
        opacity: run.attributes.opacity,
        color: run.attributes.underlineColor,
        style: run.attributes.underlineStyle || 'solid',
      });
    }
    if (run.attributes.strike) {
      lines.push({
        rect: {
          x,
          y: AttributedString.ascent(line) - Run.ascent(run) / 3,
          width,
          height: thickness,
        },
        opacity: run.attributes.opacity,
        color: run.attributes.strikeColor,
        style: run.attributes.strikeStyle || 'solid',
      });
    }
    x += width;
  }
  return lines;
}

function finalize(line: Overflowed): TextLine {
  const runs = line.runs.map((run): Run.MeasuredRun => ({
    ...run,
    height: Run.height(run),
    ascent: Run.ascent(run),
    descent: Run.descent(run),
    xAdvance: Run.advanceWidth(run),
  }));
  return {
    ...line,
    runs,
    decorationLines: decorationLines(line),
    height: Math.max(0, ...runs.map((run) => run.height)),
    ascent: Math.max(0, ...runs.map((run) => run.ascent)),
    descent: Math.max(0, ...runs.map((run) => run.descent)),
    xAdvance: runs.reduce((total, run) => total + run.xAdvance, 0),
  };
}

function finalizeBlock(lines: ReadonlyArray<Placed>): ReadonlyArray<TextLine> {
  return lines.map((line, index) => {
    const attributes = line.runs[0]?.attributes;
    const alignment = index === lines.length - 1 ? attributes?.alignLastLine : attributes?.align;
    const withoutNewLine = line.string.at(-1) === '\n' ? AttributedString.dropLast(line) : line;
    return finalize(align(adjustOverflow(withoutNewLine), alignment));
  });
}

export function layoutText(
  target: Paragraph,
  container: Container,
  options: Options,
): ReadonlyArray<TextLine> {
  const styled = {
    ...target,
    runs: target.runs.map((run) => ({ ...run, attributes: withDefaults(run.attributes) })),
  };
  const paragraphs = splitParagraphs(styled).map(processParagraph(options));
  return typeset(container, paragraphs, options).flatMap(finalizeBlock);
}
