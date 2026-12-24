// Ported from react-pdf's layout (packages/layout/src: steps/resolvePageSizes,
// steps/resolveStyles, steps/resolvePagePaddings, steps/resolvePercentHeight,
// steps/resolveInheritance, steps/resolveDimensions, steps/resolvePercentRadius,
// steps/resolveOrigins, steps/resolveZIndex, yoga and node), MIT License, Copyright (c)
// 2017-present Diego Muracciole.

import * as Effect from 'effect/Effect';
import * as Exit from 'effect/Exit';
import * as Result from 'effect/Result';

import { type Node as YogaNode, type MeasureFunction, MeasureMode, Edge } from '#yoga';

import type { ResolvedStyle } from '../style/resolvedStyle.ts';
import { percent, numberOrZero } from '../style/units.ts';
import { translate } from '../text/exclusion.ts';
import type { Box, Corners } from './box.ts';
import { openNodes } from './engine.ts';
import { resolveFloats } from './floats.ts';
import type { FlowView, Flow, FlowText } from './flow.ts';
import type { Sheet } from './preparePage.ts';
import type { StyledView, StyledText, StyledImage, Styled } from './styled.ts';
import { type Measured, measure, type Typeset, typeset } from './textParagraph.ts';
import { configure } from './yogaStyle.ts';

interface BuiltView {
  readonly _tag: 'View';
  readonly yogaNode: YogaNode;
  readonly node: StyledView;
  readonly children: ReadonlyArray<Built>;
}

interface BuiltText {
  readonly _tag: 'Text';
  readonly yogaNode: YogaNode;
  readonly node: StyledText;
  readonly measured: Measured;
}

interface BuiltImage {
  readonly _tag: 'Image';
  readonly yogaNode: YogaNode;
  readonly node: StyledImage;
}

type Built = BuiltView | BuiltText | BuiltImage;

interface Pass {
  readonly create: () => YogaNode;
  readonly measureWith: (measure: MeasureFunction) => MeasureFunction;
  readonly pageArea: number;
}

const safetyHeight = 10;

function measureImage(built: BuiltImage, pageArea: number) {
  return (width: number, widthMode: MeasureMode, height: number, heightMode: MeasureMode) => {
    const ratio = built.node.image.width / built.node.image.height;
    const area =
      pageArea -
      spacing(built, 'margin', 'Top') -
      spacing(built, 'margin', 'Bottom') -
      safetyHeight;
    if (widthMode === MeasureMode.Exactly && heightMode === MeasureMode.Undefined) {
      return { width, height: Math.min(area, width / ratio) };
    }
    if (
      heightMode === MeasureMode.Exactly &&
      (widthMode === MeasureMode.AtMost || widthMode === MeasureMode.Undefined)
    ) {
      return { width: Math.min(height * ratio, width), height };
    }
    if (widthMode === MeasureMode.Exactly && heightMode === MeasureMode.AtMost) {
      return { width, height: Math.min(height, area, width / ratio) };
    }
    if (widthMode === MeasureMode.AtMost && heightMode === MeasureMode.AtMost) {
      return ratio > 1
        ? { width, height: Math.min(width / ratio, height) }
        : { width: Math.min(height * ratio, width), height };
    }
    return { width, height };
  };
}

function build(pass: Pass, node: Styled): Built {
  const yogaNode = pass.create();
  switch (node._tag) {
    case 'View':
      return buildView(pass, yogaNode, node, node.style.height);
    case 'Image': {
      configure(yogaNode, node.style, node.style.height);
      const built: BuiltImage = { _tag: 'Image', yogaNode, node };
      yogaNode.setMeasureFunc(measureImage(built, pass.pageArea));
      return built;
    }
    case 'Text': {
      configure(yogaNode, node.style, node.style.height);
      const measured: Measured = {
        lines: node.typeset?.lines,
        alignOffset: node.typeset?.alignOffset ?? 0,
      };
      yogaNode.setMeasureFunc(pass.measureWith(measure(node.style, node.paragraph, measured)));
      return { _tag: 'Text', yogaNode, node, measured };
    }
  }
}

function buildView(
  pass: Pass,
  yogaNode: YogaNode,
  node: StyledView,
  height: number | string | undefined,
): BuiltView {
  configure(yogaNode, node.style, height);
  const children = node.children.map((child) => {
    const built = build(pass, child);
    yogaNode.insertChild(built.yogaNode, yogaNode.getChildCount());
    return built;
  });
  return { _tag: 'View', yogaNode, node, children };
}

function cornersOf(style: ResolvedStyle, { width, height }: Box): Corners {
  const corner = (value: number | string | undefined) => {
    const share = percent(value);
    return share === undefined ? value : (share / 100) * Math.min(width, height);
  };
  return {
    topLeft: corner(style.borderTopLeftRadius),
    topRight: corner(style.borderTopRightRadius),
    bottomRight: corner(style.borderBottomRightRadius),
    bottomLeft: corner(style.borderBottomLeftRadius),
  };
}

type Side = 'Top' | 'Right' | 'Bottom' | 'Left';

function spacing(
  { yogaNode, node: { style, previousBox } }: Pick<Built, 'yogaNode' | 'node'>,
  kind: 'padding' | 'margin',
  side: Side,
) {
  const key = `${kind}${side}` as const;
  const computed =
    kind === 'padding'
      ? yogaNode.getComputedPadding(Edge[side])
      : yogaNode.getComputedMargin(Edge[side]);
  return computed || previousBox?.[key] || numberOrZero(style[key]);
}

function boxOf(built: Built): Box {
  const node = built.yogaNode;
  return {
    paddingTop: spacing(built, 'padding', 'Top'),
    paddingRight: spacing(built, 'padding', 'Right'),
    paddingBottom: spacing(built, 'padding', 'Bottom'),
    paddingLeft: spacing(built, 'padding', 'Left'),
    marginTop: spacing(built, 'margin', 'Top'),
    marginRight: spacing(built, 'margin', 'Right'),
    marginBottom: spacing(built, 'margin', 'Bottom'),
    marginLeft: spacing(built, 'margin', 'Left'),
    borderTopWidth: node.getComputedBorder(Edge.Top),
    borderRightWidth: node.getComputedBorder(Edge.Right),
    borderBottomWidth: node.getComputedBorder(Edge.Bottom),
    borderLeftWidth: node.getComputedBorder(Edge.Left),
    top: node.getComputedTop() || 0,
    right: node.getComputedRight() || 0,
    bottom: node.getComputedBottom() || 0,
    left: node.getComputedLeft() || 0,
    width: node.getComputedWidth(),
    height: node.getComputedHeight(),
  };
}

function frameOf({ node }: Built, box: Box) {
  return {
    style: node.style,
    meta: node.meta,
    placement: node.placement,
    box,
    corners: node.corners ?? cornersOf(node.style, box),
  };
}

function flowOfView(built: BuiltView): FlowView<Typeset> {
  return {
    _tag: 'View',
    ...frameOf(built, boxOf(built)),
    dynamic: built.node.dynamic,
    background: built.node.background,
    children: built.children.map(flowOf),
  };
}

function flowOf(built: Built): Flow<Typeset> {
  switch (built._tag) {
    case 'View':
      return flowOfView(built);
    case 'Image':
      return { _tag: 'Image', ...frameOf(built, boxOf(built)), image: built.node.image };
    case 'Text': {
      const box = boxOf(built);
      const { node, measured } = built;
      const lines =
        measured.lines ??
        typeset(
          node.style,
          node.paragraph,
          box.width - box.paddingRight - box.paddingLeft,
          box.height - box.paddingTop - box.paddingBottom,
        );
      return {
        _tag: 'Text',
        ...frameOf(built, box),
        dynamic: node.dynamic,
        lineBreaks: node.lineBreaks,
        text: { paragraph: node.paragraph, lines, alignOffset: measured.alignOffset },
        split: node.split,
        exclusions: [],
      };
    }
  }
}

function wrapText(flow: FlowText<Typeset>): FlowText<Typeset> {
  const { style, box, text, exclusions } = flow;
  if (exclusions.length === 0) {
    return flow;
  }
  const lines = typeset(
    style,
    text.paragraph,
    box.width - box.paddingRight - box.paddingLeft,
    Infinity,
    exclusions.map((exclusion) => translate(exclusion, 0, -(box.top + box.paddingTop))),
  );
  return { ...flow, text: { ...text, lines } };
}

function finishText(flow: FlowView<Typeset>): FlowView<Typeset> {
  return {
    ...flow,
    children: flow.children.map((child) => {
      switch (child._tag) {
        case 'View':
          return finishText(child);
        case 'Text':
          return wrapText(child);
        case 'Image':
          return child;
      }
    }),
  };
}

export function relayout(
  sheet: Sheet,
  root: StyledView,
  height: number | undefined,
): Effect.Effect<FlowView<Typeset>> {
  return Effect.acquireUseRelease(
    Effect.sync(() => openNodes(sheet.yoga)),
    Effect.fnUntraced(function* ({ create }) {
      let measuring: Exit.Exit<void> = Exit.void;
      const measureWith =
        (measureNode: MeasureFunction): MeasureFunction =>
        (...constraints) =>
          Result.try(() => measureNode(...constraints)).pipe(
            Result.getOrElse((cause) => {
              measuring = Exit.die(cause);
              return { width: 0, height: 0 };
            }),
          );
      const pass = { create, measureWith, pageArea: sheet.pageArea };
      const built = buildView(pass, create(), root, height);
      built.yogaNode.calculateLayout(undefined, undefined);
      yield* measuring;

      return finishText(resolveFloats(flowOfView(built)));
    }),
    ({ free }) => Effect.sync(free),
  );
}
