// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/node, packages/layout/src/steps/resolveDimensions.ts

import {
  Edge,
  Align,
  Justify,
  FlexDirection,
  Wrap,
  PositionType,
  type Node as YogaNode,
  Display,
  Overflow,
  Gutter,
} from '#yoga';

import type { ResolvedStyle } from '../style/resolvedStyle.ts';
import { percent } from '../style/units.ts';

type YogaLength = number | `${number}%`;

function yogaLength(value: number | string): YogaLength {
  const share = percent(value);
  return share === undefined ? (value as YogaLength) : `${share}%`;
}

function setLength(value: number | string | undefined, assign: (length: YogaLength) => void) {
  if (value !== undefined && value !== 'auto') {
    assign(yogaLength(value));
  }
}

function setLengthOrAuto(
  value: number | string | undefined,
  assign: (length: YogaLength | 'auto') => void,
) {
  if (value !== undefined) {
    assign(value === 'auto' ? value : yogaLength(value));
  }
}

const edges = [
  ['Top', 'top', Edge.Top],
  ['Right', 'right', Edge.Right],
  ['Bottom', 'bottom', Edge.Bottom],
  ['Left', 'left', Edge.Left],
] as const;

function setSizes(node: YogaNode, style: ResolvedStyle) {
  setLengthOrAuto(style.height, (length) => {
    node.setHeight(length);
  });
  setLengthOrAuto(style.width, (length) => {
    node.setWidth(length);
  });
  setLength(style.minWidth, (length) => {
    node.setMinWidth(length);
  });
  setLength(style.maxWidth, (length) => {
    node.setMaxWidth(length);
  });
  setLength(style.minHeight, (length) => {
    node.setMinHeight(length);
  });
  setLength(style.maxHeight, (length) => {
    node.setMaxHeight(length);
  });
}

function setSpacing(node: YogaNode, style: ResolvedStyle) {
  for (const [side, , edge] of edges) {
    setLengthOrAuto(style[`margin${side}`], (length) => {
      node.setMargin(edge, length);
    });
  }
  for (const [side, , edge] of edges) {
    setLength(style[`padding${side}`], (length) => {
      node.setPadding(edge, length);
    });
  }
}

const positions: Readonly<Record<string, PositionType>> = {
  absolute: PositionType.Absolute,
  relative: PositionType.Relative,
  static: PositionType.Static,
};

function setPosition(node: YogaNode, style: ResolvedStyle) {
  if (style.position !== undefined) {
    node.setPositionType(positions[style.position] ?? PositionType.Relative);
  }
  for (const [, offset, edge] of edges) {
    if (style[offset] === 'auto') {
      node.setPositionAuto(edge);
    } else {
      setLength(style[offset], (length) => {
        node.setPosition(edge, length);
      });
    }
  }
}

function setBorders(node: YogaNode, style: ResolvedStyle) {
  for (const [side, , edge] of edges) {
    const width = style[`border${side}Width`];
    if (percent(width) !== undefined) {
      throw new Error("You can't pass percentage values to border property");
    }
    if (width !== undefined && width !== 'auto') {
      node.setBorder(edge, width as number);
    }
  }
}

const aligns: Readonly<Record<string, Align>> = {
  'flex-start': Align.FlexStart,
  center: Align.Center,
  'flex-end': Align.FlexEnd,
  stretch: Align.Stretch,
  baseline: Align.Baseline,
  'space-between': Align.SpaceBetween,
  'space-around': Align.SpaceAround,
  'space-evenly': Align.SpaceEvenly,
};

const justifies: Readonly<Record<string, Justify>> = {
  center: Justify.Center,
  'flex-end': Justify.FlexEnd,
  'space-between': Justify.SpaceBetween,
  'space-around': Justify.SpaceAround,
  'space-evenly': Justify.SpaceEvenly,
};

const directions: Readonly<Record<string, FlexDirection>> = {
  row: FlexDirection.Row,
  'row-reverse': FlexDirection.RowReverse,
  'column-reverse': FlexDirection.ColumnReverse,
};

const wraps: Readonly<Record<string, Wrap>> = {
  wrap: Wrap.Wrap,
  'wrap-reverse': Wrap.WrapReverse,
};

function setFlexbox(node: YogaNode, style: ResolvedStyle) {
  node.setFlexDirection(directions[style.flexDirection ?? ''] ?? FlexDirection.Column);
  node.setAlignSelf(aligns[style.alignSelf ?? ''] ?? Align.Auto);
  node.setAlignContent(aligns[style.alignContent ?? ''] ?? Align.Auto);
  node.setAlignItems(aligns[style.alignItems ?? ''] ?? Align.Stretch);
  if (style.justifyContent !== undefined) {
    node.setJustifyContent(justifies[style.justifyContent] ?? Justify.FlexStart);
  }
  node.setFlexWrap(wraps[style.flexWrap ?? ''] ?? Wrap.NoWrap);
  setLengthOrAuto(style.flexBasis, (length) => {
    node.setFlexBasis(length);
  });
  node.setFlexGrow(style.flexGrow || 0);
  node.setFlexShrink(style.flexShrink ?? 1);
  setLength(style.rowGap, (length) => {
    node.setGap(Gutter.Row, length);
  });
  setLength(style.columnGap, (length) => {
    node.setGap(Gutter.Column, length);
  });
}

export function applyStyle(node: YogaNode, style: ResolvedStyle) {
  setSizes(node, style);
  setSpacing(node, style);
  setPosition(node, style);
  setBorders(node, style);
  node.setDisplay(style.display === 'none' ? Display.None : Display.Flex);
  if (style.overflow !== undefined) {
    node.setOverflow(style.overflow === 'hidden' ? Overflow.Hidden : Overflow.Visible);
  }
  if (style.aspectRatio !== undefined) {
    node.setAspectRatio(style.aspectRatio);
  }
  setFlexbox(node, style);
}
