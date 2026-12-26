// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/steps/relayoutPage.ts,
//   packages/layout/src/steps/resolveDimensions.ts,
//   packages/layout/src/steps/resolvePercentRadius.ts,
//   packages/layout/src/steps/resolveTextLayout.ts

import * as Effect from 'effect/Effect';
import * as Exit from 'effect/Exit';
import * as Result from 'effect/Result';

import type { MeasureFunction } from '#yoga';

import type { ResolvedStyle } from '../style/resolvedStyle.ts';
import { fixedPercent } from '../style/units.ts';
import { type Box, contentWidth, type Corners } from './box.ts';
import { buildView } from './buildPage.ts';
import type { Built, BuiltText, BuiltView } from './built.ts';
import { boxOf } from './computedBox.ts';
import { openNodes } from './engine.ts';
import { floatSide, resolveFloats } from './floats.ts';
import type { Flow, FlowText, FlowView } from './flow.ts';
import type { Sheet } from './preparePage.ts';
import { restyleView } from './restyle.ts';
import type { StyledView } from './styled.ts';
import { typeset } from './textParagraph.ts';

function cornersOf(style: ResolvedStyle, { width, height }: Box): Corners {
  const shorterSide = Math.min(width, height);
  return {
    topLeft: fixedPercent(style.borderTopLeftRadius, shorterSide),
    topRight: fixedPercent(style.borderTopRightRadius, shorterSide),
    bottomRight: fixedPercent(style.borderBottomRightRadius, shorterSide),
    bottomLeft: fixedPercent(style.borderBottomLeftRadius, shorterSide),
  };
}

function flowFrame(built: Built) {
  const { style, meta, placement, previous } = built.node;
  const box = boxOf(built);
  return { style, meta, placement, box, corners: previous?.corners ?? cornersOf(style, box) };
}

function flowView(built: BuiltView): FlowView {
  return {
    _tag: 'View',
    ...flowFrame(built),
    dynamic: built.node.dynamic,
    background: built.node.background,
    children: built.children.map(flowOf),
  };
}

function flowText(built: BuiltText): FlowText {
  const { node, measured } = built;
  const frame = flowFrame(built);
  const { box, style } = frame;
  const lines =
    measured.lines ??
    typeset(style, node.paragraph, {
      width: contentWidth(box),
      height: box.height - box.paddingTop - box.paddingBottom,
    });
  return {
    _tag: 'Text',
    ...frame,
    dynamic: node.dynamic,
    lineBreaks: node.lineBreaks,
    text: { paragraph: node.paragraph, lines, alignOffset: measured.alignOffset },
    split: node.split,
  };
}

function flowOf(built: Built): Flow {
  switch (built._tag) {
    case 'View':
      return flowView(built);
    case 'Text':
      return flowText(built);
    case 'Image':
      return { _tag: 'Image', ...flowFrame(built), image: built.node.image };
  }
}

export function layOutPage(
  { yoga, pageArea }: Sheet,
  root: StyledView,
  height: number | undefined,
): Effect.Effect<FlowView> {
  return Effect.acquireUseRelease(
    Effect.sync(() => openNodes(yoga)),
    Effect.fnUntraced(function* ({ create }) {
      let measuring: Exit.Exit<void> = Exit.void;
      const guardMeasure =
        (measureNode: MeasureFunction): MeasureFunction =>
        (...constraints) =>
          Result.try(() => measureNode(...constraints)).pipe(
            Result.getOrElse((cause) => {
              measuring = Exit.die(cause);
              return { width: 0, height: 0 };
            }),
          );
      const page = buildView({ createNode: create, guardMeasure, pageArea }, root);
      page.yogaNode.setHeight(height ?? 'auto');
      page.yogaNode.calculateLayout(undefined, undefined);
      yield* measuring;

      return resolveFloats(flowView(page));
    }),
    ({ free }) => Effect.sync(free),
  );
}

function hasFloat({ children }: FlowView): boolean {
  return children.some(
    (child) => floatSide(child.style) !== undefined || (child._tag === 'View' && hasFloat(child)),
  );
}

export const layOutAroundFloats = Effect.fnUntraced(function* (
  sheet: Sheet,
  root: StyledView,
  height: number | undefined,
) {
  const page = yield* layOutPage(sheet, root, height);

  if (!hasFloat(page)) {
    return page;
  }
  return yield* layOutPage(sheet, restyleView(page), height);
});
