// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/textkit/src/layout/layoutParagraph.ts,
//   packages/textkit/src/layout/typesetter.ts, packages/textkit/src/paragraph,
//   packages/textkit/src/rect/partition.ts

import * as AttributedString from './attributedString.ts';
import { type Exclusion, type LineRects, lineRects } from './exclusion.ts';
import { type BreakableText, breakLines, type BrokenLine, widestSyllable } from './linebreak.ts';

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
  const last = lines.at(-1);
  return last === undefined ? 0 : last.box.y + last.box.height;
}

function lineLengths(rects: LineRects, indent: number): ReadonlyArray<number> {
  const [first, ...others] = rects.map(({ width }) => width);
  return others.length === 0
    ? [(first ?? 0) - indent, first ?? 0]
    : [(first ?? 0) - indent, ...others];
}

function fillRects(
  lines: ReadonlyArray<BrokenLine>,
  rects: LineRects,
  { paragraph, indent }: { readonly paragraph: number; readonly indent: number },
): ReadonlyArray<PlacedLine> {
  let [rect, ...free] = rects;
  let { y } = rect;
  return lines.map((line, index) => {
    const lineIndent = index === 0 ? indent : 0;
    const height = AttributedString.height(line);
    const [next] = free;
    if (next !== undefined && index > 0) {
      rect = next;
      free = free.slice(1);
      y = next.y;
    }
    const box = { x: rect.x + lineIndent, y, width: rect.width - lineIndent, height };
    y += height;
    return { ...line, box, start: { ...line.start, paragraph } };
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

function linesAbove(bottom: number, lines: ReadonlyArray<PlacedLine>) {
  const cut = lines.findIndex(({ box }) => box.y + box.height >= bottom);
  return cut === -1 ? lines : lines.slice(0, cut);
}

export function placeLines(
  paragraphs: ReadonlyArray<BreakableText>,
  container: Container,
): ReadonlyArray<ReadonlyArray<PlacedLine>> {
  const placed: Array<ReadonlyArray<PlacedLine>> = [];
  let linesLeft = container.maxLines ?? Infinity;
  let area = { x: 0, y: 0, width: container.width, height: container.height };
  for (const [index, paragraph] of paragraphs.entries()) {
    if (linesLeft <= 0) {
      break;
    }
    const rects = lineRects(area, container.exclusions, {
      height: AttributedString.height(paragraph),
      minWidth:
        container.exclusions.length === 0 ? 0 : Math.min(area.width, widestSyllable(paragraph)),
      maxLines: paragraph.string.length,
    });
    const { indent } = paragraph;
    const broken = breakLines(paragraph, lineLengths(rects, indent));
    const lines = fillRects(broken, rects, { paragraph: index, indent });
    const kept = lines.slice(0, linesLeft);
    const bottom = linesHeight(kept);
    if (bottom > container.height) {
      placed.push(truncate(linesAbove(container.height, kept)));
      break;
    }
    placed.push(container.truncate && kept.length < lines.length ? truncate(kept) : kept);
    linesLeft -= kept.length;
    area = { ...area, y: bottom, height: container.height - bottom };
  }
  return placed;
}
