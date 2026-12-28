// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/text/getLineTop.ts,
//   packages/layout/src/text/lineIndexAtHeight.ts, packages/layout/src/text/splitText.ts

import { hasAutoHeight } from '../style/resolvedStyle.ts';
import { contentArea } from './box.ts';
import type { FlowText } from './flow.ts';
import { aboveCut, belowCut, hasOwnHeight, overruns } from './pageCut.ts';
import type { FirstContent } from './splitNodes.ts';
import { textHeight } from './textParagraph.ts';

function linesWithin({ text: { lines, top } }: FlowText, height: number) {
  const cut = lines.findIndex(({ box }) => overruns(box.y - top + box.height, height));
  return cut === -1 ? lines.length : cut;
}

function linesToKeep(node: FlowText, height: number) {
  const { orphans, widows } = node.lineBreaks;
  const count = node.text.lines.length;
  const fitting = linesWithin(node, height);
  if (fitting === 0 || fitting === count) {
    return fitting;
  }
  if (fitting < orphans || count < orphans + widows) {
    return 0;
  }
  if (count === orphans + widows) {
    return orphans;
  }
  return count - fitting < widows ? count - widows : fitting;
}

export function splitText(
  node: FlowText,
  pageHeight: number,
  firstContent: FirstContent,
): {
  readonly current: FlowText;
  readonly next: FlowText | undefined;
  readonly hasContentOnThisPage: boolean;
} {
  const { box, style, text } = node;
  const height = pageHeight - box.top;
  const linesTop = contentArea(box).top;
  const linesRoom = height - linesTop;
  const { lines } = text;
  const kept =
    firstContent === 'mustStay'
      ? Math.max(linesWithin(node, linesRoom), 1)
      : linesToKeep(node, linesRoom);
  const isSized = hasOwnHeight(node);
  const isWhole = kept >= lines.length;
  const end = linesTop + textHeight(text) + box.paddingBottom + box.borderBottomWidth;
  const continuesBox = isWhole && (box.borderBottomWidth > 0 || overruns(box.height, end));
  const firstLeft = lines[kept];
  const below = belowCut(
    node,
    firstLeft === undefined ? height : Math.min(height, linesTop + firstLeft.box.y - text.top),
  );
  const above = aboveCut(node, isSized || continuesBox ? height : undefined);
  return {
    current: {
      ...above,
      ...(isWhole && hasAutoHeight(node.style)
        ? { style: { ...above.style, height: undefined, minHeight: above.style.height } }
        : {}),
      dynamic: isWhole ? node.dynamic : undefined,
      text: {
        ...text,
        lines: lines.slice(0, kept),
        minHeight: isWhole ? Math.min(text.minHeight, Math.max(0, linesRoom)) : 0,
      },
      part: isWhole ? node.part : 'ended',
    },
    next:
      isWhole && !isSized && !continuesBox
        ? undefined
        : {
            ...below,
            style: {
              ...below.style,
              maxLines: style.maxLines === undefined ? undefined : style.maxLines - kept,
            },
            dynamic: undefined,
            text: {
              ...text,
              lines: lines.slice(kept),
              top: lines[kept]?.box.y ?? 0,
              minHeight: 0,
            },
            part: firstLeft === undefined ? 'ended' : 'rest',
          },
    hasContentOnThisPage: kept > 0 || lines.length === 0,
  };
}
