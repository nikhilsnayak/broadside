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
import { type Box, contentArea, type Corners } from './box.ts';
import { buildView } from './buildPage.ts';
import type { Built, BuiltText, BuiltView } from './built.ts';
import { boxOf } from './computedBox.ts';
import { openNodes } from './engine.ts';
import {
  hasClearance,
  hasFloats,
  hasSettled,
  pinFloats,
  resolveFloats,
} from './floats/resolveFloats.ts';
import type { Flow, FlowText, FlowView } from './flow.ts';
import type { Sheet } from './preparePage.ts';
import { type Clearing, restyleView } from './restyle.ts';
import type { StyledView } from './styled.ts';
import { heightLimit, typesetWithin } from './textParagraph.ts';

const roundsToSettle = 10;
const roundsToHold = 20;
const maxRounds = 40;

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
  const { style, meta, placement, corners, clearance, pinned } = built.node;
  const computed = boxOf(built.yogaNode);
  const box = { ...computed, marginTop: clearance?.marginTop ?? computed.marginTop };
  return {
    style,
    meta,
    placement,
    box,
    corners: corners ?? cornersOf(style, box),
    clearance,
    pinned,
  };
}

function flowView(built: BuiltView): FlowView {
  return {
    _tag: 'View',
    ...flowFrame(built),
    dynamic: built.node.dynamic,
    background: built.node.background,
    part: built.node.part,
    children: built.children.map(flowOf),
  };
}

function flowText(built: BuiltText): FlowText {
  const { node, measured } = built;
  const frame = flowFrame(built);
  const { width, height: offered } = contentArea(frame.box);
  const height = heightLimit(frame.style, offered, () => frame.box.height - offered);
  const lines = typesetWithin(node, measured.typeset, { width, height });
  return {
    _tag: 'Text',
    ...frame,
    dynamic: node.dynamic,
    lineBreaks: node.lineBreaks,
    text: { ...lines, paragraph: node.paragraph },
    part: node.part,
    wrapsFloats: node.wrapsFloats,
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

function layOutOnce(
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

      return flowView(page);
    }),
    ({ free }) => Effect.sync(free),
  );
}

export const layOutPage = Effect.fnUntraced(function* (
  sheet: Sheet,
  root: StyledView,
  height: number | undefined,
) {
  const page = yield* layOutOnce(sheet, root, height);
  if (!hasFloats(page)) {
    return page;
  }
  let clearing: Clearing = hasClearance(page.children) ? 'belowFloats' : 'beforeFloats';
  let resolved = resolveFloats(page, 'mayShrink');
  for (let round = 0; round < maxRounds; round += 1) {
    const laid: FlowView = yield* layOutOnce(sheet, restyleView(resolved, clearing), height);
    const shrinking = round < roundsToSettle ? 'mayShrink' : 'keepsHeight';
    resolved = resolveFloats(round < roundsToHold ? laid : pinFloats(laid), shrinking);
    if (hasSettled(laid, resolved, clearing)) {
      if (clearing === 'belowFloats' || !hasClearance(resolved.children)) {
        return resolved;
      }
      clearing = 'belowFloats';
      resolved = pinFloats(resolved);
    }
  }
  return resolved;
});

const outerSpacing: ResolvedStyle = {
  minWidth: undefined,
  maxWidth: undefined,
  marginTop: undefined,
  marginRight: undefined,
  marginBottom: undefined,
  marginLeft: undefined,
};

export function layOutAlone(sheet: Sheet, view: FlowView): Effect.Effect<FlowView> {
  const { box } = view;
  const { paddingTop, paddingRight, paddingBottom, paddingLeft, width } = box;
  const paddings = { paddingTop, paddingRight, paddingBottom, paddingLeft };
  const style = { ...view.style, ...outerSpacing, ...paddings, width };
  return layOutPage(sheet, restyleView({ ...view, style }), undefined).pipe(
    Effect.map(({ box: { height }, children }) => ({
      ...view,
      box: { ...box, height: Math.min(box.height, height) },
      children,
    })),
  );
}
