// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/textkit/src/layout/layoutParagraph.ts,
//   packages/textkit/src/layout/typesetter.ts, packages/textkit/src/paragraph,
//   packages/textkit/src/rect/partition.ts

import * as AttributedString from './attributedString.ts';
import { type Exclusion, type LineRects, lineRects } from './exclusion.ts';
import { type SyllabifiedText, breakLines } from './linebreak.ts';

type PlacedLine = AttributedString.PlacedLine;

export interface Container {
  readonly width: number;
  readonly height: number;
  readonly maxLines: number | undefined;
  readonly truncate: boolean;
  readonly exclusions: ReadonlyArray<Exclusion>;
}

const ellipsis = 0x2026;

export function linesHeight(lines: ReadonlyArray<PlacedLine>) {
  return lines.reduce((total, line) => total + line.box.height, 0);
}

function lineLengths(rects: LineRects, indent: number): ReadonlyArray<number> {
  const [first, ...others] = rects.map(({ width }) => width);
  return others.length === 0
    ? [(first ?? 0) - indent, first ?? 0]
    : [(first ?? 0) - indent, ...others];
}

function fillRects(
  lines: ReadonlyArray<AttributedString.AttributedString>,
  rects: LineRects,
  indent: number,
): ReadonlyArray<PlacedLine> {
  let [rect, ...free] = rects;
  let { y } = rect;
  return lines.map((line, index) => {
    const lineIndent = index === 0 ? indent : 0;
    const lineHeight = line.runs[0]?.attributes.lineHeight ?? 0;
    const height = Math.max(AttributedString.height(line), lineHeight);
    const [next] = free;
    if (next !== undefined && y + height > rect.y + rect.height) {
      rect = next;
      free = free.slice(1);
      y = next.y;
    }
    const box = { x: rect.x + lineIndent, y, width: rect.width - lineIndent, height };
    y += height;
    return { ...line, box };
  });
}

function truncate(lines: ReadonlyArray<PlacedLine>): ReadonlyArray<PlacedLine> {
  const last = lines.at(-1);
  if (last === undefined) {
    return lines;
  }
  const trimmed = AttributedString.trim(last);
  return trimmed.runs.length === 0
    ? lines
    : [...lines.slice(0, -1), AttributedString.append(ellipsis, trimmed)];
}

function linesAbove(height: number, lines: ReadonlyArray<PlacedLine>) {
  const above: Array<PlacedLine> = [];
  let bottom = 0;
  for (const line of lines) {
    bottom += line.box.height;
    if (bottom >= height) {
      break;
    }
    above.push(line);
  }
  return above;
}

export function placeLines(
  paragraphs: ReadonlyArray<SyllabifiedText>,
  container: Container,
  hyphenationPenalty: number | undefined,
): ReadonlyArray<ReadonlyArray<PlacedLine>> {
  const placed: Array<ReadonlyArray<PlacedLine>> = [];
  let linesLeft = container.maxLines ?? Infinity;
  let area = { x: 0, y: 0, width: container.width, height: container.height };
  for (const paragraph of paragraphs) {
    if (linesLeft <= 0) {
      break;
    }
    const rects = lineRects(area, container.exclusions, {
      height: AttributedString.height(paragraph),
      maxLines: paragraph.string.length,
    });
    const indent = paragraph.runs[0]?.attributes.indent ?? 0;
    const broken = breakLines(paragraph, lineLengths(rects, indent), hyphenationPenalty);
    const lines = fillRects(broken, rects, indent);
    const kept = lines.slice(0, linesLeft);
    const height = linesHeight(kept);
    if (height > area.height) {
      placed.push(truncate(linesAbove(area.height, kept)));
      break;
    }
    placed.push(container.truncate && kept.length < lines.length ? truncate(kept) : kept);
    linesLeft -= kept.length;
    area = { ...area, y: area.y + height, height: area.height - height };
  }
  return placed;
}
