// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/steps/resolveDimensions.ts

import type { MeasureFunction, Node as YogaNode } from '#yoga';

import type { Built, BuiltImage, BuiltText, BuiltView } from './built.ts';
import { measureImage } from './measureImage.ts';
import type { Styled, StyledImage, StyledText, StyledView } from './styled.ts';
import { measure, type Measured } from './textParagraph.ts';
import { applyStyle } from './yogaStyle.ts';

interface BuildContext {
  readonly createNode: () => YogaNode;
  readonly guardMeasure: (measureNode: MeasureFunction) => MeasureFunction;
  readonly pageArea: number;
}

export function buildView(context: BuildContext, node: StyledView): BuiltView {
  const yogaNode = context.createNode();
  applyStyle(yogaNode, node.style);
  const children = node.children.map((child) => {
    const built = build(context, child);
    yogaNode.insertChild(built.yogaNode, yogaNode.getChildCount());
    return built;
  });
  return { _tag: 'View', yogaNode, node, children };
}

function buildText(context: BuildContext, node: StyledText): BuiltText {
  const yogaNode = context.createNode();
  applyStyle(yogaNode, node.style);
  const measured: Measured = {
    lines: node.typeset?.lines,
    alignOffset: node.typeset?.alignOffset ?? 0,
  };
  yogaNode.setMeasureFunc(context.guardMeasure(measure(node.style, node.paragraph, measured)));
  return { _tag: 'Text', yogaNode, node, measured };
}

function buildImage(context: BuildContext, node: StyledImage): BuiltImage {
  const yogaNode = context.createNode();
  applyStyle(yogaNode, node.style);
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
