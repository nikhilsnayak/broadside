import { type Flow, isFixed, isRowStyle } from '../flow.ts';
import { hasOwnHeight } from './pageCut.ts';
import type { Split, Room } from './split.ts';
import { splitColumn } from './splitColumn.ts';
import { splitRow } from './splitRow.ts';

function needsNextPage(node: Flow): boolean {
  if (isFixed(node)) {
    return false;
  }
  if (node._tag === 'Image' || node.part === 'whole' || hasOwnHeight(node)) {
    return true;
  }
  const { paddingBottom, borderBottomWidth } = node.box;
  return (
    paddingBottom + borderBottomWidth > 0 ||
    (node._tag === 'Text'
      ? node.text.lines.length > 0
      : node.dynamic !== undefined || node.children.some(needsNextPage))
  );
}

export function splitChildren(nodes: ReadonlyArray<Flow>, room: Room): Split {
  const split = isRowStyle(room.parent.style) ? splitRow(nodes, room) : splitColumn(nodes, room);
  const endsHere =
    room.remainder === 'drop' && split.oversized.length > 0 && !split.next.some(needsNextPage);
  return endsHere ? { ...split, next: split.next.filter(isFixed) } : split;
}
