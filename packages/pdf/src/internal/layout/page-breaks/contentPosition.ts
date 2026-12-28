import { contentArea } from '../box.ts';
import { canWrap, type Flow, isFixed, isInFlow } from '../flow.ts';
import { overruns } from './pageCut.ts';
import type { Room } from './split.ts';

export function spaceAboveLines(node: Flow) {
  const [line] = node._tag === 'Text' ? node.text.lines : [];
  return line === undefined || node._tag !== 'Text' ? 0 : line.box.y - node.text.top;
}

export function drawnTop(node: Flow) {
  const isTextWithLines = node._tag === 'Text' && node.text.lines.length > 0;
  return node.box.top + (isTextWithLines ? contentArea(node.box).top + spaceAboveLines(node) : 0);
}

export function contentTop(node: Flow): number {
  const inside =
    node._tag === 'View' && canWrap(node) ? node.children.filter(isInFlow).map(contentTop) : [];
  return node.box.top + (inside.length === 0 ? 0 : Math.min(...inside));
}

export function fitsNothing(node: Flow, room: Pick<Room, 'height' | 'fullPageHeight'>): boolean {
  if (node._tag === 'Text') {
    const line = node.text.lines[0];
    return (
      line !== undefined &&
      line.box.height <= room.fullPageHeight &&
      overruns(drawnTop(node) + line.box.height, room.height)
    );
  }
  const inside = node._tag === 'View' && canWrap(node) ? node.children.filter(isInFlow) : [];
  const height = room.height - node.box.top;
  return inside.length > 0 && inside.every((child) => fitsNothing(child, { ...room, height }));
}

export function startsUnder(top: number, node: Flow) {
  const { box } = node;
  const bottom = box.top + box.height + box.marginBottom;
  return !isFixed(node) && !overruns(bottom, top);
}

export function endsOnPage(node: Flow, height: number) {
  const { top, height: own } = node.box;
  return canWrap(node) ? top < height : !overruns(top + own, height);
}
