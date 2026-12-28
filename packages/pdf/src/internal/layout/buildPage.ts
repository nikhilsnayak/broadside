// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/steps/resolveDimensions.ts

import { Edge, type MeasureFunction, type Node as YogaNode } from '#yoga';

import { extraMargin } from './box.ts';
import type { Built, BuiltImage, BuiltText, BuiltView } from './built.ts';
import { measureImage } from './measureImage.ts';
import type { Styled, StyledImage, StyledText, StyledView } from './styled.ts';
import { measure } from './textParagraph.ts';
import { applyStyle } from './yogaStyle.ts';

interface BuildContext {
  readonly createNode: () => YogaNode;
  readonly guardMeasure: (measureNode: MeasureFunction) => MeasureFunction;
  readonly pageArea: number;
}

function applyFrame(yogaNode: YogaNode, { style, clearance, pinned }: Styled) {
  applyStyle(yogaNode, style);
  if (clearance !== undefined) {
    yogaNode.setMargin(Edge.Top, clearance.marginTop + extraMargin(clearance));
  }
  if (pinned !== undefined) {
    yogaNode.setPosition(Edge.Top, pinned.top);
    yogaNode.setPosition(Edge.Bottom, undefined);
    if (pinned.height !== undefined) {
      yogaNode.setHeight(pinned.height);
    }
  }
}

export function buildView(context: BuildContext, node: StyledView): BuiltView {
  const yogaNode = context.createNode();
  applyFrame(yogaNode, node);
  const children = node.children.map((child) => {
    const built = build(context, child);
    yogaNode.insertChild(built.yogaNode, yogaNode.getChildCount());
    return built;
  });
  return { _tag: 'View', yogaNode, node, children };
}

function buildText(context: BuildContext, node: StyledText): BuiltText {
  const yogaNode = context.createNode();
  applyFrame(yogaNode, node);
  const built: BuiltText = { _tag: 'Text', yogaNode, node, measured: { typeset: node.typeset } };
  yogaNode.setMeasureFunc(context.guardMeasure(measure(built)));
  return built;
}

function buildImage(context: BuildContext, node: StyledImage): BuiltImage {
  const yogaNode = context.createNode();
  applyFrame(yogaNode, node);
  const built: BuiltImage = { _tag: 'Image', yogaNode, node };
  yogaNode.setMeasureFunc(measureImage(built, context.pageArea));
  return built;
}

function build(context: BuildContext, node: Styled): Built {
  switch (node._tag) {
    case 'View':
      return buildView(context, node);
    case 'Text':
      return buildText(context, node);
    case 'Image':
      return buildImage(context, node);
  }
}
