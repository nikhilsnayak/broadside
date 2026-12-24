// Ported from react-pdf's layout (packages/layout/src: steps/resolvePageSizes,
// steps/resolveStyles, steps/resolvePagePaddings, steps/resolvePercentHeight,
// steps/resolveInheritance, steps/resolveDimensions, steps/resolvePercentRadius,
// steps/resolveOrigins, steps/resolveZIndex, yoga and node), MIT License, Copyright (c)
// 2017-present Diego Muracciole.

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

type Setter = {
  readonly fixed: (value: number) => void;
  readonly percent: (value: number) => void;
  readonly auto?: () => void;
};

function set(value: number | string | undefined, setter: Setter) {
  if (value === undefined) {
    return;
  }
  const share = percent(value);
  if (share !== undefined) {
    setter.percent(share);
  } else if (value === 'auto') {
    setter.auto?.();
  } else {
    setter.fixed(value as number);
  }
}

const edges = [
  ['Top', 'top', Edge.Top],
  ['Right', 'right', Edge.Right],
  ['Bottom', 'bottom', Edge.Bottom],
  ['Left', 'left', Edge.Left],
] as const;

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

const positions: Readonly<Record<string, PositionType>> = {
  absolute: PositionType.Absolute,
  relative: PositionType.Relative,
  static: PositionType.Static,
};

export function configure(
  node: YogaNode,
  style: ResolvedStyle,
  height: number | string | undefined,
) {
  set(height, {
    fixed: (v) => {
      node.setHeight(v);
    },
    percent: (v) => {
      node.setHeightPercent(v);
    },
    auto: () => {
      node.setHeightAuto();
    },
  });
  set(style.width, {
    fixed: (v) => {
      node.setWidth(v);
    },
    percent: (v) => {
      node.setWidthPercent(v);
    },
    auto: () => {
      node.setWidthAuto();
    },
  });
  set(style.minWidth, {
    fixed: (v) => {
      node.setMinWidth(v);
    },
    percent: (v) => {
      node.setMinWidthPercent(v);
    },
  });
  set(style.maxWidth, {
    fixed: (v) => {
      node.setMaxWidth(v);
    },
    percent: (v) => {
      node.setMaxWidthPercent(v);
    },
  });
  set(style.minHeight, {
    fixed: (v) => {
      node.setMinHeight(v);
    },
    percent: (v) => {
      node.setMinHeightPercent(v);
    },
  });
  set(style.maxHeight, {
    fixed: (v) => {
      node.setMaxHeight(v);
    },
    percent: (v) => {
      node.setMaxHeightPercent(v);
    },
  });
  for (const [side, , edge] of edges) {
    set(style[`margin${side}`], {
      fixed: (v) => {
        node.setMargin(edge, v);
      },
      percent: (v) => {
        node.setMarginPercent(edge, v);
      },
      auto: () => {
        node.setMarginAuto(edge);
      },
    });
  }
  for (const [side, , edge] of edges) {
    set(style[`padding${side}`], {
      fixed: (v) => {
        node.setPadding(edge, v);
      },
      percent: (v) => {
        node.setPaddingPercent(edge, v);
      },
    });
  }
  if (style.position !== undefined) {
    node.setPositionType(positions[style.position] ?? PositionType.Relative);
  }
  for (const [, offset, edge] of edges) {
    set(style[offset], {
      fixed: (v) => {
        node.setPosition(edge, v);
      },
      percent: (v) => {
        node.setPositionPercent(edge, v);
      },
      auto: () => {
        node.setPositionAuto(edge);
      },
    });
  }
  for (const [side, , edge] of edges) {
    set(style[`border${side}Width`], {
      fixed: (v) => {
        node.setBorder(edge, v);
      },
      percent: () => {
        throw new Error("You can't pass percentage values to border property");
      },
    });
  }
  node.setDisplay(style.display === 'none' ? Display.None : Display.Flex);
  node.setFlexDirection(directions[style.flexDirection ?? ''] ?? FlexDirection.Column);
  node.setAlignSelf(aligns[style.alignSelf ?? ''] ?? Align.Auto);
  node.setAlignContent(aligns[style.alignContent ?? ''] ?? Align.Auto);
  node.setAlignItems(aligns[style.alignItems ?? ''] ?? Align.Stretch);
  if (style.justifyContent !== undefined) {
    node.setJustifyContent(justifies[style.justifyContent] ?? Justify.FlexStart);
  }
  node.setFlexWrap(wraps[style.flexWrap ?? ''] ?? Wrap.NoWrap);
  if (style.overflow !== undefined) {
    node.setOverflow(style.overflow === 'hidden' ? Overflow.Hidden : Overflow.Visible);
  }
  if (style.aspectRatio !== undefined) {
    node.setAspectRatio(style.aspectRatio);
  }
  set(style.flexBasis, {
    fixed: (v) => {
      node.setFlexBasis(v);
    },
    percent: (v) => {
      node.setFlexBasisPercent(v);
    },
    auto: () => {
      node.setFlexBasisAuto();
    },
  });
  node.setFlexGrow(style.flexGrow || 0);
  node.setFlexShrink(style.flexShrink ?? 1);
  set(style.rowGap, {
    fixed: (v) => {
      node.setGap(Gutter.Row, v);
    },
    percent: (v) => {
      node.setGapPercent(Gutter.Row, v);
    },
  });
  set(style.columnGap, {
    fixed: (v) => {
      node.setGap(Gutter.Column, v);
    },
    percent: (v) => {
      node.setGapPercent(Gutter.Column, v);
    },
  });
}
