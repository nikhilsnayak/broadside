import type { ResolvedStyle } from '../style/resolvedStyle.ts';
import { numberOrZero } from '../style/units.ts';
import { type Flow, isInFlow, isWrapping } from './flow.ts';
import { rounding } from './rounding.ts';

export function leftInLine({ style, box }: Flow, isReversed: boolean) {
  const offset = numberOrZero(style.left);
  return isReversed ? box.left + offset : box.left - offset;
}

export function linesOf(nodes: ReadonlyArray<Flow>, style: ResolvedStyle) {
  if (!isWrapping(style)) {
    return [nodes];
  }
  const isReversed = style.flexDirection === 'row-reverse';
  const lines: Array<Array<Flow>> = [[]];
  let previous: Flow | undefined;
  for (const node of nodes) {
    if (isInFlow(node)) {
      const [before, after] = isReversed ? [node, previous] : [previous, node];
      const startsLine =
        before !== undefined &&
        after !== undefined &&
        leftInLine(after, isReversed) - after.box.marginLeft <
          leftInLine(before, isReversed) + before.box.width + before.box.marginRight - rounding;
      if (startsLine) {
        lines.push([]);
      }
      previous = node;
    }
    lines.at(-1)?.push(node);
  }
  return lines;
}
