import { isSet } from '../style/resolvedStyle.ts';
import { isStretched } from './anchor.ts';
import { contentTop } from './contentPosition.ts';
import { canWrap, type Flow } from './flow.ts';
import { overruns } from './pageCut.ts';
import type { Split, Room } from './split.ts';
import { splitNode } from './splitView.ts';

export function splitAbsolute(
  child: Flow,
  room: Room,
  whenTooLow: 'mayMove' | 'mustStay' = 'mayMove',
): Split {
  const { top, height } = child.box;
  const whole = { current: [child], next: [], oversized: [], hasContentOnThisPage: true };
  const moved = { current: [], next: [child], oversized: [], hasContentOnThisPage: false };
  if (top >= room.height) {
    return moved;
  }
  if (!overruns(top + height, room.height)) {
    return whole;
  }
  if (!canWrap(child) && height > room.fullPageHeight) {
    return isStretched(child)
      ? { ...whole, current: [{ ...child, style: { ...child.style, height: room.height - top } }] }
      : { ...whole, oversized: [child] };
  }
  const firstContent = top <= 0 ? room.firstContent : 'mayMove';
  const split = splitNode(child, { ...room, firstContent });
  const startsBelow = contentTop(child) >= room.height || height > room.fullPageHeight;
  const followsParent = isStretched(child) && firstContent !== 'mustStay';
  if (split !== undefined && (split.hasContentOnThisPage || startsBelow || followsParent)) {
    return {
      ...split,
      current: [split.current],
      next:
        split.next === undefined
          ? []
          : [
              {
                ...split.next,
                style: {
                  ...split.next.style,
                  top: Math.max(0, top - child.box.marginTop),
                  bottom: isSet(child.style.top) ? child.style.bottom : undefined,
                },
              },
            ],
    };
  }
  if (whenTooLow === 'mustStay') {
    return { ...whole, oversized: [child] };
  }
  return firstContent === 'mustStay' ? whole : moved;
}
