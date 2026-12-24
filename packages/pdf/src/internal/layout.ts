// Ported from react-pdf's layout (packages/layout/src: steps/resolvePageSizes,
// steps/resolveStyles, steps/resolvePagePaddings, steps/resolvePercentHeight,
// steps/resolveInheritance, steps/resolveDimensions, steps/resolvePercentRadius,
// steps/resolveOrigins, steps/resolveZIndex, yoga and node), MIT License, Copyright (c)
// 2017-present Diego Muracciole.

import * as Effect from 'effect/Effect';
import * as Exit from 'effect/Exit';
import * as Result from 'effect/Result';

import {
  Align,
  Display,
  Edge,
  FlexDirection,
  Gutter,
  Justify,
  loadYoga,
  MeasureMode,
  Overflow,
  PositionType,
  Wrap,
  type MeasureFunction,
  type Node as YogaNode,
  type Yoga,
} from '#yoga';

import { resolveFloats, type Flow, type FlowText, type FlowView } from './float.ts';
import type { FontStack } from './fonts.ts';
import type { Hyphenate } from './hyphenation/hyphenate.ts';
import type { LoadedImage } from './images.ts';
import { dpiOf, pageSize } from './page.ts';
import { percent, resolve, type Container, type Resolved } from './style.ts';
import { translate, type Exclusion } from './text/exclusion.ts';
import { fragments, type Inline } from './text/fragments.ts';
import { layoutText } from './text/layout.ts';
import { fromFragments, type TextLine } from './text/string.ts';
import type {
  Dynamic,
  Hyphenation,
  LineBreaks,
  Node,
  OutlineEntry,
  Page,
  Placement,
  RenderProps,
  Phrase,
  Span,
} from './tree.ts';

export interface Box {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
  readonly paddingTop: number;
  readonly paddingRight: number;
  readonly paddingBottom: number;
  readonly paddingLeft: number;
  readonly marginTop: number;
  readonly marginRight: number;
  readonly marginBottom: number;
  readonly marginLeft: number;
  readonly borderTopWidth: number;
  readonly borderRightWidth: number;
  readonly borderBottomWidth: number;
  readonly borderLeftWidth: number;
}

export interface Point {
  readonly left: number;
  readonly top: number;
}

export interface Corners {
  readonly topLeft: number | string | undefined;
  readonly topRight: number | string | undefined;
  readonly bottomRight: number | string | undefined;
  readonly bottomLeft: number | string | undefined;
}

export type Spacing = Pick<
  Box,
  | 'paddingTop'
  | 'paddingRight'
  | 'paddingBottom'
  | 'paddingLeft'
  | 'marginTop'
  | 'marginRight'
  | 'marginBottom'
  | 'marginLeft'
>;

export interface Radii {
  readonly topLeft: number;
  readonly topRight: number;
  readonly bottomRight: number;
  readonly bottomLeft: number;
}

interface Frame {
  readonly style: Resolved;
  readonly render: RenderProps;
  readonly box: Box;
  readonly origin: Point;
  readonly radii: Radii;
}

export interface LaidView extends Frame {
  readonly _tag: 'View';
  readonly background: LoadedImage | undefined;
  readonly children: ReadonlyArray<Laid>;
}

export interface LaidText extends Frame {
  readonly _tag: 'Text';
  readonly lines: ReadonlyArray<TextLine>;
  readonly alignOffset: number;
  readonly bookmarks: ReadonlyArray<OutlineEntry>;
}

export interface LaidImage extends Frame {
  readonly _tag: 'Image';
  readonly image: LoadedImage;
}

export type Laid = LaidView | LaidText | LaidImage;

export interface LaidPage extends LaidView {
  readonly dpi: number;
}

let loading: Promise<Yoga> | undefined;

export const loadEngine: Effect.Effect<Yoga> = Effect.promise(() => (loading ??= loadYoga())).pipe(
  Effect.tapDefect(() =>
    Effect.sync(() => {
      loading = undefined;
    }),
  ),
);

export interface Paragraph {
  readonly inline: Inline;
  readonly hyphenation: Hyphenation;
  readonly hyphenate: Hyphenate;
  readonly fontStack: FontStack;
  readonly missingCharacter: string | undefined;
  readonly bookmarks: ReadonlyArray<OutlineEntry>;
}

export interface Typeset {
  readonly paragraph: Paragraph;
  readonly lines: ReadonlyArray<TextLine>;
  readonly alignOffset: number;
}

interface StyledFrame {
  readonly style: Resolved;
  readonly render: RenderProps;
  readonly placement: Placement;
  readonly corners: Corners | undefined;
  readonly previousBox: Spacing | undefined;
}

export interface StyledView extends StyledFrame {
  readonly _tag: 'View';
  readonly dynamic: Dynamic | undefined;
  readonly background: LoadedImage | undefined;
  readonly children: ReadonlyArray<Styled>;
}

export interface StyledText extends StyledFrame {
  readonly _tag: 'Text';
  readonly dynamic: Dynamic | undefined;
  readonly lineBreaks: LineBreaks;
  readonly paragraph: Paragraph;
  readonly typeset: Omit<Typeset, 'paragraph'> | undefined;
  readonly split: boolean;
}

interface StyledImage extends StyledFrame {
  readonly _tag: 'Image';
  readonly image: LoadedImage;
}

export type Styled = StyledView | StyledText | StyledImage;

const inheritable = [
  'color',
  'fontFamily',
  'fontSize',
  'fontStyle',
  'fontWeight',
  'hyphens',
  'letterSpacing',
  'opacity',
  'textDecoration',
  'textTransform',
  'lineHeight',
  'textAlign',
] as const satisfies ReadonlyArray<keyof Resolved>;

const inheritableInText = [...inheritable, 'backgroundColor'] as const;

function inherit(
  style: Resolved,
  from: Resolved,
  keys: ReadonlyArray<(typeof inheritableInText)[number]>,
): Resolved {
  const inherited: Record<string, unknown> = {};
  for (const key of keys) {
    if (key in from) {
      inherited[key] = from[key];
    }
  }
  const decoration =
    'textDecoration' in style
      ? [from.textDecoration, style.textDecoration]
          .filter((value) => value && value !== 'none')
          .join(' ')
      : from.textDecoration;
  return 'textDecoration' in style || 'textDecoration' in from
    ? { ...inherited, ...style, textDecoration: decoration }
    : { ...inherited, ...style };
}

function inline(
  container: Container,
  node: Pick<Span, 'link' | 'children'>,
  style: Resolved,
  parentLink: string | undefined,
): Inline {
  const link = parentLink || node.link?.target;
  const own = node.link === undefined ? style : inherit({}, style, inheritable);
  return {
    _tag: 'Inline',
    style: own,
    link,
    children: node.children.map((child): Inline['children'][number] => {
      if (typeof child === 'string') {
        return child;
      }
      if (child._tag === 'Image') {
        const { width, height } = resolve(container, child.style);
        return {
          _tag: 'Attachment',
          width: typeof width === 'number' ? width : undefined,
          height: typeof height === 'number' ? height : undefined,
          image: child.image,
        };
      }
      return inline(
        container,
        child,
        inherit(resolve(container, child.style), own, inheritableInText),
        link,
      );
    }),
  };
}

export interface Scope {
  readonly container: Container;
  readonly hyphenate: Hyphenate;
  readonly fontStack: FontStack;
  readonly missingCharacter: string | undefined;
}

export function paragraphOf(
  { container, hyphenate, fontStack, missingCharacter }: Scope,
  hyphenation: Hyphenation,
  children: ReadonlyArray<Phrase>,
  style: Resolved,
): Paragraph {
  return {
    inline: inline(container, { link: undefined, children }, style, undefined),
    hyphenation,
    hyphenate,
    fontStack,
    missingCharacter,
    bookmarks: bookmarksOf(children),
  };
}

function bookmarksOf(children: ReadonlyArray<Phrase>): ReadonlyArray<OutlineEntry> {
  return children.flatMap((child) =>
    typeof child === 'string'
      ? []
      : [
          ...(child.bookmark === undefined ? [] : [child.bookmark]),
          ...(child._tag === 'Span' ? bookmarksOf(child.children) : []),
        ],
  );
}

export function styled(scope: Scope, node: Node, parent: Resolved): Styled {
  const style = inherit(resolve(scope.container, node.style), parent, inheritable);
  const frame = {
    style,
    render: node.render,
    placement: node.placement,
    corners: undefined,
    previousBox: undefined,
  };
  switch (node._tag) {
    case 'Image':
      return { _tag: 'Image', ...frame, image: node.image };
    case 'Text':
      return {
        _tag: 'Text',
        ...frame,
        dynamic: node.content._tag === 'Render' ? node.content.dynamic : undefined,
        lineBreaks: node.lineBreaks,
        paragraph: paragraphOf(
          scope,
          node.hyphenation,
          node.content._tag === 'Children' ? node.content.children : [],
          style,
        ),
        typeset: undefined,
        split: false,
      };
    case 'View':
      return {
        _tag: 'View',
        ...frame,
        dynamic: node.content._tag === 'Render' ? node.content.dynamic : undefined,
        background: node.background,
        children:
          node.content._tag === 'Children'
            ? node.content.children.map((child) => styled(scope, child, style))
            : [],
      };
  }
}

function fixedPercent(value: number | string | undefined, of: number) {
  const share = percent(value);
  return share === undefined ? value : (share / 100) * of;
}

function numeric(value: number | string | undefined) {
  return typeof value === 'number' ? value : 0;
}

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

function configure(node: YogaNode, style: Resolved, height: number | string | undefined) {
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

const alignFactors: Readonly<Record<string, number>> = { center: 0.5, right: 1 };

interface Measured {
  lines: ReadonlyArray<TextLine> | undefined;
  alignOffset: number;
}

function linesWidth(lines: ReadonlyArray<TextLine>) {
  return Math.max(0, ...lines.map((line) => line.xAdvance));
}

function linesHeight(lines: ReadonlyArray<TextLine>) {
  return lines.reduce((total, line) => total + line.box.height, 0);
}

function typeset(
  style: Resolved,
  text: Paragraph,
  width: number,
  height: number,
  exclusions: ReadonlyArray<Exclusion> = [],
) {
  return layoutText(
    fromFragments(fragments(text.inline, text.fontStack, text.missingCharacter)),
    {
      width,
      height: height || Infinity,
      maxLines: style.maxLines,
      truncate: style.textOverflow === 'ellipsis',
      exclusions,
    },
    {
      hyphenate: text.hyphenate,
      hyphens: style.hyphens,
      hyphenationCallback: text.hyphenation.hyphenationCallback,
      hyphenationPenalty: text.hyphenation.hyphenationPenalty,
    },
  );
}

function measure(style: Resolved, text: Paragraph, measured: Measured) {
  return (width: number, widthMode: MeasureMode, height: number) => {
    if (widthMode === MeasureMode.Exactly) {
      measured.lines ??= typeset(style, text, width, height);
      return { width, height: linesHeight(measured.lines) };
    }
    if (widthMode === MeasureMode.AtMost) {
      if (measured.lines === undefined) {
        measured.lines = typeset(style, text, width, height);
        measured.alignOffset =
          (width - linesWidth(measured.lines)) * (alignFactors[style.textAlign ?? ''] || 0);
      }
      return {
        width: Math.min(width, linesWidth(measured.lines)),
        height: linesHeight(measured.lines),
      };
    }
    return { width: Number.NaN, height: Number.NaN };
  };
}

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

function zIndexOrder(a: Laid, b: Laid) {
  const za = a.style.zIndex;
  const zb = b.style.zIndex;
  if (!za && !zb) {
    return 0;
  }
  if (!za) {
    return 1;
  }
  if (!zb) {
    return -1;
  }
  return zb - za;
}

function originOf(style: Resolved, { left, top, width, height }: Box): Point {
  const offset = (value: number | string | undefined, size: number, axis: string) => {
    const at = value ?? '50%';
    const share = percent(at);
    const resolved = share === undefined ? at : (share / 100) * size;
    if (typeof resolved !== 'number') {
      throw new Error(`Invalid origin offset${axis}: ${resolved}`);
    }
    return resolved;
  };
  return {
    left: left + offset(style.transformOriginX, width, 'X'),
    top: top + offset(style.transformOriginY, height, 'Y'),
  };
}

function cornersOf(style: Resolved, { width, height }: Box): Corners {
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

function radiiOf(corners: Corners, { width, height }: Box): Radii {
  const radius = (value: number | string | undefined) =>
    Math.min(typeof value === 'number' ? value : 0, 0.5 * width, 0.5 * height);
  return {
    topLeft: radius(corners.topLeft),
    topRight: radius(corners.topRight),
    bottomRight: radius(corners.bottomRight),
    bottomLeft: radius(corners.bottomLeft),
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
  return computed || previousBox?.[key] || numeric(style[key]);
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
    render: node.render,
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

function finishView(flow: FlowView<Typeset>): LaidView {
  return {
    _tag: 'View',
    style: flow.style,
    render: flow.render,
    box: flow.box,
    radii: radiiOf(flow.corners, flow.box),
    origin: originOf(flow.style, flow.box),
    background: flow.background,
    children: flow.children.map(finish).toSorted(zIndexOrder),
  };
}

function frameOfFlow(flow: Flow<Typeset>) {
  return {
    style: flow.style,
    render: flow.render,
    box: flow.box,
    radii: radiiOf(flow.corners, flow.box),
    origin: originOf(flow.style, flow.box),
  };
}

function finish(flow: Flow<Typeset>): Laid {
  switch (flow._tag) {
    case 'View':
      return finishView(flow);
    case 'Image':
      return { _tag: 'Image', ...frameOfFlow(flow), image: flow.image };
    case 'Text':
      return {
        _tag: 'Text',
        ...frameOfFlow(flow),
        lines: flow.text.lines,
        alignOffset: flow.text.alignOffset,
        bookmarks: flow.text.paragraph.bookmarks,
      };
  }
}

export function restyleView(flow: FlowView<Typeset>): StyledView {
  return {
    _tag: 'View',
    style: flow.style,
    render: flow.render,
    placement: flow.placement,
    corners: flow.corners,
    previousBox: flow.box,
    dynamic: flow.dynamic,
    background: flow.background,
    children: flow.children.map(restyle),
  };
}

export function restyle(flow: Flow<Typeset>): Styled {
  const frame = {
    style: flow.style,
    render: flow.render,
    placement: flow.placement,
    corners: flow.corners,
    previousBox: flow.box,
  };
  switch (flow._tag) {
    case 'View':
      return {
        _tag: 'View',
        ...frame,
        dynamic: flow.dynamic,
        background: flow.background,
        children: flow.children.map(restyle),
      };
    case 'Image':
      return { _tag: 'Image', ...frame, image: flow.image };
    case 'Text':
      return {
        _tag: 'Text',
        ...frame,
        dynamic: flow.dynamic,
        lineBreaks: flow.lineBreaks,
        paragraph: flow.text.paragraph,
        typeset: { lines: flow.text.lines, alignOffset: flow.text.alignOffset },
        split: flow.split,
      };
  }
}

export interface Sheet {
  readonly yoga: Yoga;
  readonly scope: Scope;
  readonly dpi: number;
  readonly wrap: boolean;
  readonly height: number | undefined;
  readonly pageArea: number;
  readonly paddingTop: number;
  readonly paddingBottom: number;
}

function openNodes(yoga: Yoga) {
  const config = yoga.Config.create();
  config.setPointScaleFactor(0);
  const nodes: Array<YogaNode> = [];
  return {
    create: () => {
      const node = yoga.Node.createWithConfig(config);
      nodes.push(node);
      return node;
    },
    free: () => {
      for (const node of nodes) {
        node.free();
      }
      config.free();
    },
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

export function preparePage(
  yoga: Yoga,
  resources: Omit<Scope, 'container'>,
  page: Page,
): { readonly sheet: Sheet; readonly root: StyledView } {
  const dpi = dpiOf(page.props);
  const size = pageSize(page.props, dpi);
  const container: Container = {
    width: size.width,
    height: size.height ?? Number.NaN,
    dpi,
    remBase: 18,
  };
  const resolved = resolve(container, { ...page.style, ...size });
  const style: Resolved = {
    ...resolved,
    paddingTop: fixedPercent(resolved.paddingTop, container.height),
    paddingRight: fixedPercent(resolved.paddingRight, size.width),
    paddingBottom: fixedPercent(resolved.paddingBottom, container.height),
    paddingLeft: fixedPercent(resolved.paddingLeft, size.width),
  };
  const scope: Scope = { ...resources, container };
  const children = page.children.map((child) => {
    const node = styled(scope, child, style);
    if (size.height === undefined) {
      return node;
    }
    const area = size.height - numeric(style.paddingTop) - numeric(style.paddingBottom);
    return { ...node, style: { ...node.style, height: fixedPercent(node.style.height, area) } };
  });
  const paddingTop = numeric(style.paddingTop);
  const paddingBottom = numeric(style.paddingBottom);
  return {
    sheet: {
      yoga,
      scope,
      dpi,
      wrap: page.props.wrap !== false,
      height: size.height,
      pageArea: size.height === undefined ? Infinity : size.height - paddingTop - paddingBottom,
      paddingTop,
      paddingBottom,
    },
    root: {
      _tag: 'View',
      style,
      render: page.render,
      placement: { _tag: 'Flowing', break: false, wrap: true, minPresenceAhead: 0 },
      corners: undefined,
      previousBox: undefined,
      dynamic: undefined,
      background: undefined,
      children,
    },
  };
}

export function finishPage(sheet: Sheet, flow: FlowView<Typeset>): LaidPage {
  return {
    ...finishView(flow),
    dpi: sheet.dpi,
  };
}
