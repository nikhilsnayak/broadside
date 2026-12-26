// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/text/getLineTop.ts,
//   packages/layout/src/text/lineIndexAtHeight.ts, packages/layout/src/text/splitText.ts

import type { FlowText } from './flow.ts';
import { overruns, withoutBottomEdge, withoutTopEdge } from './pageCut.ts';

function linesWithin({ text: { lines } }: FlowText, height: number) {
  const start = lines[0]?.box.y ?? 0;
  const cut = lines.findIndex(({ box }) => overruns(box.y - start + box.height, height));
  return cut === -1 ? lines.length : cut;
}

function linesToKeep(node: FlowText, height: number) {
  const { orphans, widows } = node.lineBreaks;
  const count = node.text.lines.length;
  const fitting = linesWithin(node, height);
  if (fitting === 0) {
    return 0;
  }
  if (count < orphans) {
    return count;
  }
  if (fitting < orphans || count < orphans + widows) {
    return 0;
  }
  if (count === orphans + widows) {
    return orphans;
  }
  return count - fitting < widows ? count - widows : fitting;
}

function atLeastOneLine(node: FlowText, height: number) {
  return Math.min(Math.max(linesWithin(node, height), 1), node.text.lines.length);
}

export function splitText(
  node: FlowText,
  pageHeight: number,
  mustPlaceFirst: boolean,
): { readonly current: FlowText; readonly next: FlowText } {
  const height = pageHeight - node.box.top;
  const kept = mustPlaceFirst ? atLeastOneLine(node, height) : linesToKeep(node, height);
  const { lines } = node.text;
  return {
    current: {
      ...withoutBottomEdge(node),
      dynamic: kept === lines.length ? node.dynamic : undefined,
      text: { ...node.text, lines: lines.slice(0, kept) },
      split: true,
    },
    next: {
      ...withoutTopEdge(node),
      dynamic: kept === 0 && lines.length > 0 ? node.dynamic : undefined,
      text: { ...node.text, lines: lines.slice(kept) },
      split: true,
    },
  };
}
