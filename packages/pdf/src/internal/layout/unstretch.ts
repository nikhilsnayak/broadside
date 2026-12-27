import * as Effect from 'effect/Effect';

import { hasAutoHeight } from '../style/resolvedStyle.ts';
import { numberOrZero } from '../style/units.ts';
import { withBasisKept } from './anchor.ts';
import { contentArea } from './box.ts';
import { type Flow, type FlowView, isInFlow, isRowStyle } from './flow.ts';
import { layOutAlone } from './layOutPage.ts';
import { heightsRepeatedAfter, overruns } from './pageCut.ts';
import type { Sheet } from './preparePage.ts';
import { heightOf } from './textParagraph.ts';

interface PageEnd {
  readonly height: number;
  readonly fullPageHeight: number;
}

function wraps({ placement }: Flow) {
  return placement._tag === 'Fixed' || placement.wrap;
}

const unstretched = Effect.fnUntraced(function* (sheet: Sheet, node: Flow): Effect.fn.Return<Flow> {
  const { box, style } = node;
  if (!hasAutoHeight(style) || style.aspectRatio !== undefined) {
    return node;
  }
  if (node._tag === 'View') {
    return yield* layOutAlone(sheet, node);
  }
  const content = contentArea(box);
  const inside =
    node._tag === 'Text'
      ? heightOf(node.text)
      : (content.width * node.image.height) / node.image.width;
  const natural = Math.max(numberOrZero(style.minHeight), box.height - content.height + inside);
  return { ...node, box: { ...box, height: Math.min(box.height, natural) } };
});

export const unstretchAtPageEnd = Effect.fnUntraced(function* (
  sheet: Sheet,
  view: FlowView,
  { height, fullPageHeight }: PageEnd,
): Effect.fn.Return<ReadonlyArray<Flow>> {
  const isStretched = (child: Flow) =>
    isInFlow(child) &&
    (isRowStyle(view.style) ||
      (hasAutoHeight(view.style) && numberOrZero(child.style.flexGrow) > 0));
  const repeated = heightsRepeatedAfter(view.children, view.style, fullPageHeight);
  return yield* Effect.forEach(
    view.children,
    Effect.fnUntraced(function* (child, index): Effect.fn.Return<Flow> {
      const { box } = child;
      const below = repeated[index] ?? 0;
      const end = height - below;
      if (box.top >= end || !overruns(box.top + box.height, end)) {
        return child;
      }
      if (!wraps(child)) {
        const natural = yield* isStretched(child)
          ? unstretched(sheet, withBasisKept(child, view))
          : Effect.succeed(child);

        return { ...natural, style: child.style };
      }
      if (child._tag !== 'View') {
        return child;
      }
      const children = yield* unstretchAtPageEnd(sheet, child, {
        height: end - box.top,
        fullPageHeight: fullPageHeight - below,
      });

      return { ...child, children };
    }),
    { concurrency: 1 },
  );
});
