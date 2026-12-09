// Ported from react-pdf's layout (packages/layout/src: steps/resolvePageSizes,
// steps/resolveStyles, steps/resolvePagePaddings, steps/resolvePercentHeight,
// steps/resolveInheritance, steps/resolveDimensions, steps/resolvePercentRadius,
// steps/resolveOrigins, steps/resolveZIndex, yoga and node), MIT License, Copyright (c)
// 2017-present Diego Muracciole.

import { Effect } from 'effect';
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
} from 'yoga-layout/load';
import type { Node as YogaNode, Yoga } from 'yoga-layout/load';

import { resolveFloats } from './float.ts';
import type { Flow, FlowText, FlowView } from './float.ts';
import type { Hyphenate } from './hyphenation/hyphenate.ts';
import type { LoadedImage } from './images.ts';
import { dpiOf, pageSize } from './page.ts';
import { percent, resolve } from './style.ts';
import type { Container, Resolved } from './style.ts';
import { translate } from './text/exclusion.ts';
import type { Exclusion } from './text/exclusion.ts';
import { fragments } from './text/fragments.ts';
import type { Inline } from './text/fragments.ts';
import { layoutText } from './text/layout.ts';
import { fromFragments } from './text/string.ts';
import type { TextLine } from './text/string.ts';
import type { Hyphenation, Node, Page, RenderProps, TextNode } from './tree.ts';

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
  readonly children: ReadonlyArray<Laid>;
}

export interface LaidText extends Frame {
  readonly _tag: 'Text';
  readonly lines: ReadonlyArray<TextLine>;
  readonly alignOffset: number;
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

export const loadEngine: Effect.Effect<Yoga> = Effect.promise(
  () =>
    (loading ??= loadYoga().catch((error: unknown) => {
      loading = undefined;
      throw error;
    })),
);

interface Paragraph {
  readonly inline: Inline;
  readonly hyphenation: Hyphenation;
  readonly hyphenate: Hyphenate;
}

interface StyledView {
  readonly _tag: 'View';
  readonly style: Resolved;
  readonly render: RenderProps;
  readonly children: ReadonlyArray<Styled>;
}

interface StyledText {
  readonly _tag: 'Text';
  readonly style: Resolved;
  readonly render: RenderProps;
  readonly paragraph: Paragraph;
}

interface StyledImage {
  readonly _tag: 'Image';
  readonly style: Resolved;
  readonly render: RenderProps;
  readonly image: LoadedImage;
}

type Styled = StyledView | StyledText | StyledImage;

const inheritable = [
  'color',
  'fontFamily',
  'fontSize',
  'fontStyle',
  'fontWeight',
  'letterSpacing',
  'opacity',
  'textDecoration',
  'textTransform',
  'lineHeight',
  'textAlign',
] as const satisfies ReadonlyArray<keyof Resolved>;

const inheritableInText = [...inheritable, 'backgroundColor'] as const;

const inherit = (
  style: Resolved,
  from: Resolved,
  keys: ReadonlyArray<(typeof inheritableInText)[number]>,
): Resolved => {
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
};

const inline = (
  container: Container,
  node: TextNode,
  style: Resolved,
  parentLink: string | undefined,
): Inline => {
  const link = parentLink || node.render.link?.target;
  const own = node.render.link === undefined ? style : inherit({}, style, inheritable);
  return {
    style: own,
    link,
    children: node.children.map((child) =>
      typeof child === 'string'
        ? child
        : inline(
            container,
            child,
            inherit(resolve(container, child.style), own, inheritableInText),
            link,
          ),
    ),
  };
};

const styled = (
  container: Container,
  hyphenate: Hyphenate,
  node: Node,
  parent: Resolved,
): Styled => {
  const style = inherit(resolve(container, node.style), parent, inheritable);
  if (node._tag === 'Image') {
    return { _tag: 'Image', style, render: node.render, image: node.image };
  }
  if (node._tag === 'Text') {
    return {
      _tag: 'Text',
      style,
      render: node.render,
      paragraph: {
        inline: inline(container, node, style, undefined),
        hyphenation: node.hyphenation,
        hyphenate,
      },
    };
  }
  return {
    _tag: 'View',
    style,
    render: node.render,
    children: node.children.map((child) => styled(container, hyphenate, child, style)),
  };
};

const fixedPercent = (value: number | string | undefined, of: number) => {
  const share = percent(value);
  return share === undefined ? value : (share / 100) * of;
};

const numeric = (value: number | string | undefined) => (typeof value === 'number' ? value : 0);

type Setter = {
  readonly fixed: (value: number) => void;
  readonly percent: (value: number) => void;
  readonly auto?: () => void;
};

const set = (value: number | string | undefined, setter: Setter) => {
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
};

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

const configure = (node: YogaNode, style: Resolved, height: number | string | undefined) => {
  set(height, {
    fixed: (v) => node.setHeight(v),
    percent: (v) => node.setHeightPercent(v),
    auto: () => node.setHeightAuto(),
  });
  set(style.width, {
    fixed: (v) => node.setWidth(v),
    percent: (v) => node.setWidthPercent(v),
    auto: () => node.setWidthAuto(),
  });
  set(style.minWidth, {
    fixed: (v) => node.setMinWidth(v),
    percent: (v) => node.setMinWidthPercent(v),
  });
  set(style.maxWidth, {
    fixed: (v) => node.setMaxWidth(v),
    percent: (v) => node.setMaxWidthPercent(v),
  });
  set(style.minHeight, {
    fixed: (v) => node.setMinHeight(v),
    percent: (v) => node.setMinHeightPercent(v),
  });
  set(style.maxHeight, {
    fixed: (v) => node.setMaxHeight(v),
    percent: (v) => node.setMaxHeightPercent(v),
  });
  for (const [side, , edge] of edges) {
    set(style[`margin${side}`], {
      fixed: (v) => node.setMargin(edge, v),
      percent: (v) => node.setMarginPercent(edge, v),
      auto: () => node.setMarginAuto(edge),
    });
  }
  for (const [side, , edge] of edges) {
    set(style[`padding${side}`], {
      fixed: (v) => node.setPadding(edge, v),
      percent: (v) => node.setPaddingPercent(edge, v),
    });
  }
  if (style.position !== undefined) {
    node.setPositionType(positions[style.position] ?? PositionType.Relative);
  }
  for (const [, offset, edge] of edges) {
    set(style[offset], {
      fixed: (v) => node.setPosition(edge, v),
      percent: (v) => node.setPositionPercent(edge, v),
      auto: () => node.setPositionAuto(edge),
    });
  }
  for (const [side, , edge] of edges) {
    set(style[`border${side}Width`], {
      fixed: (v) => node.setBorder(edge, v),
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
    fixed: (v) => node.setFlexBasis(v),
    percent: (v) => node.setFlexBasisPercent(v),
    auto: () => node.setFlexBasisAuto(),
  });
  node.setFlexGrow(style.flexGrow || 0);
  node.setFlexShrink(style.flexShrink ?? 1);
  set(style.rowGap, {
    fixed: (v) => node.setGap(Gutter.Row, v),
    percent: (v) => node.setGapPercent(Gutter.Row, v),
  });
  set(style.columnGap, {
    fixed: (v) => node.setGap(Gutter.Column, v),
    percent: (v) => node.setGapPercent(Gutter.Column, v),
  });
};

const alignFactors: Readonly<Record<string, number>> = { center: 0.5, right: 1 };

interface Measured {
  lines: ReadonlyArray<TextLine> | undefined;
  alignOffset: number;
}

const linesWidth = (lines: ReadonlyArray<TextLine>) =>
  Math.max(0, ...lines.map((line) => line.xAdvance));

const linesHeight = (lines: ReadonlyArray<TextLine>) =>
  lines.reduce((total, line) => total + line.box.height, 0);

const typeset = (
  style: Resolved,
  text: Paragraph,
  width: number,
  height: number,
  exclusions: ReadonlyArray<Exclusion> = [],
) =>
  layoutText(
    fromFragments(fragments(text.inline)),
    {
      width,
      height: height || Infinity,
      maxLines: style.maxLines,
      truncate: style.textOverflow === 'ellipsis',
      exclusions,
    },
    {
      hyphenate: text.hyphenate,
      hyphenationCallback: text.hyphenation.hyphenationCallback,
      hyphenationPenalty: text.hyphenation.hyphenationPenalty,
    },
  );

const measure =
  (style: Resolved, text: Paragraph, measured: Measured) =>
  (width: number, widthMode: MeasureMode, height: number) => {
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

interface BuiltView {
  readonly _tag: 'View';
  readonly yogaNode: YogaNode;
  readonly style: Resolved;
  readonly render: RenderProps;
  readonly children: ReadonlyArray<Built>;
}

interface BuiltText {
  readonly _tag: 'Text';
  readonly yogaNode: YogaNode;
  readonly style: Resolved;
  readonly render: RenderProps;
  readonly paragraph: Paragraph;
  readonly measured: Measured;
}

interface BuiltImage {
  readonly _tag: 'Image';
  readonly yogaNode: YogaNode;
  readonly style: Resolved;
  readonly render: RenderProps;
  readonly image: LoadedImage;
}

type Built = BuiltView | BuiltText | BuiltImage;

interface Seed {
  readonly corners: Corners;
  readonly text?: Typeset | undefined;
}

interface Pass {
  readonly create: () => YogaNode;
  readonly seeds: ReadonlyMap<Resolved, Seed>;
  readonly pageArea: number;
}

const safetyHeight = 10;

const measureImage =
  ({ width: imageWidth, height: imageHeight }: LoadedImage, style: Resolved, pageArea: number) =>
  (width: number, widthMode: MeasureMode, height: number, heightMode: MeasureMode) => {
    const ratio = imageWidth / imageHeight;
    const area = pageArea - numeric(style.marginTop) - numeric(style.marginBottom) - safetyHeight;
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

const build = (pass: Pass, node: Styled): Built => {
  if (node._tag === 'View') {
    return buildView(pass, node, node.style.height);
  }
  if (node._tag === 'Image') {
    const yogaNode = pass.create();
    configure(yogaNode, node.style, node.style.height);
    yogaNode.setMeasureFunc(measureImage(node.image, node.style, pass.pageArea));
    return { ...node, yogaNode };
  }
  const yogaNode = pass.create();
  configure(yogaNode, node.style, node.style.height);
  const seed = pass.seeds.get(node.style)?.text;
  const measured: Measured = { lines: seed?.lines, alignOffset: seed?.alignOffset ?? 0 };
  yogaNode.setMeasureFunc(measure(node.style, node.paragraph, measured));
  return {
    _tag: 'Text',
    yogaNode,
    style: node.style,
    render: node.render,
    paragraph: node.paragraph,
    measured,
  };
};

const buildView = (
  pass: Pass,
  node: StyledView,
  height: number | string | undefined,
): BuiltView => {
  const yogaNode = pass.create();
  configure(yogaNode, node.style, height);
  const children = node.children.map((child) => {
    const built = build(pass, child);
    yogaNode.insertChild(built.yogaNode, yogaNode.getChildCount());
    return built;
  });
  return { _tag: 'View', yogaNode, style: node.style, render: node.render, children };
};

const zIndexOrder = (a: Laid, b: Laid) => {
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
};

const originOf = (style: Resolved, { left, top, width, height }: Box): Point => {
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
};

const cornersOf = (style: Resolved, { width, height }: Box): Corners => {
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
};

const radiiOf = (corners: Corners, { width, height }: Box): Radii => {
  const radius = (value: number | string | undefined) =>
    Math.min(typeof value === 'number' ? value : 0, 0.5 * width, 0.5 * height);
  return {
    topLeft: radius(corners.topLeft),
    topRight: radius(corners.topRight),
    bottomRight: radius(corners.bottomRight),
    bottomLeft: radius(corners.bottomLeft),
  };
};

const boxOf = ({ yogaNode: node, style }: Built): Box => {
  return {
    paddingTop: node.getComputedPadding(Edge.Top) || numeric(style.paddingTop),
    paddingRight: node.getComputedPadding(Edge.Right) || numeric(style.paddingRight),
    paddingBottom: node.getComputedPadding(Edge.Bottom) || numeric(style.paddingBottom),
    paddingLeft: node.getComputedPadding(Edge.Left) || numeric(style.paddingLeft),
    marginTop: node.getComputedMargin(Edge.Top) || numeric(style.marginTop),
    marginRight: node.getComputedMargin(Edge.Right) || numeric(style.marginRight),
    marginBottom: node.getComputedMargin(Edge.Bottom) || numeric(style.marginBottom),
    marginLeft: node.getComputedMargin(Edge.Left) || numeric(style.marginLeft),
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
};

interface Typeset {
  readonly paragraph: Paragraph;
  readonly lines: ReadonlyArray<TextLine>;
  readonly alignOffset: number;
}

const frameOf = (pass: Pass, built: Built) => {
  const box = boxOf(built);
  const corners = pass.seeds.get(built.style)?.corners ?? cornersOf(built.style, box);
  return { style: built.style, render: built.render, box, corners };
};

const flowOfView = (pass: Pass, built: BuiltView): FlowView<Typeset> => ({
  _tag: 'View',
  ...frameOf(pass, built),
  children: built.children.map((child) => flowOf(pass, child)),
});

const flowOf = (pass: Pass, built: Built): Flow<Typeset> => {
  if (built._tag === 'View') {
    return flowOfView(pass, built);
  }
  if (built._tag === 'Image') {
    return { _tag: 'Image', ...frameOf(pass, built), image: built.image };
  }
  const frame = frameOf(pass, built);
  const { box } = frame;
  const lines =
    built.measured.lines ??
    typeset(
      built.style,
      built.paragraph,
      box.width - box.paddingRight - box.paddingLeft,
      box.height - box.paddingTop - box.paddingBottom,
    );
  const text = { paragraph: built.paragraph, lines, alignOffset: built.measured.alignOffset };
  return { _tag: 'Text', ...frame, text, exclusions: [] };
};

const wrapText = (flow: FlowText<Typeset>): FlowText<Typeset> => {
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
};

const finishText = (flow: FlowView<Typeset>): FlowView<Typeset> => ({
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
});

const nodesOf = (flow: Flow<Typeset>): ReadonlyArray<Flow<Typeset>> =>
  flow._tag === 'View' ? [flow, ...flow.children.flatMap(nodesOf)] : [flow];

const seedOf = (flow: Flow<Typeset>): readonly [Resolved, Seed] => [
  flow.style,
  { corners: flow.corners, text: flow._tag === 'Text' ? flow.text : undefined },
];

const finishView = (flow: FlowView<Typeset>): LaidView => ({
  _tag: 'View',
  style: flow.style,
  render: flow.render,
  box: flow.box,
  radii: radiiOf(flow.corners, flow.box),
  origin: originOf(flow.style, flow.box),
  children: flow.children.map(finish).toSorted(zIndexOrder),
});

const frameOfFlow = (flow: Flow<Typeset>) => ({
  style: flow.style,
  render: flow.render,
  box: flow.box,
  radii: radiiOf(flow.corners, flow.box),
  origin: originOf(flow.style, flow.box),
});

const finish = (flow: Flow<Typeset>): Laid => {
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
      };
  }
};

export const layoutPage = (yoga: Yoga, hyphenate: Hyphenate, page: Page): LaidPage => {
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
  const children = page.children.map((child) => {
    const node = styled(container, hyphenate, child, style);
    if (size.height === undefined) {
      return node;
    }
    const area = size.height - numeric(style.paddingTop) - numeric(style.paddingBottom);
    return { ...node, style: { ...node.style, height: fixedPercent(node.style.height, area) } };
  });

  const root: StyledView = { _tag: 'View', style, render: page.render, children };
  const pageArea =
    size.height === undefined
      ? Infinity
      : size.height - numeric(style.paddingTop) - numeric(style.paddingBottom);
  const flow = (seeds: ReadonlyMap<Resolved, Seed>) => {
    const config = yoga.Config.create();
    config.setPointScaleFactor(0);
    const created: Array<YogaNode> = [];
    const create = () => {
      const node = yoga.Node.createWithConfig(config);
      created.push(node);
      return node;
    };
    try {
      const pass = { create, seeds, pageArea };
      const built = buildView(pass, root, size.height);
      built.yogaNode.calculateLayout(undefined, undefined);
      return finishText(resolveFloats(flowOfView(pass, built)));
    } finally {
      for (const node of created) {
        node.free();
      }
      config.free();
    }
  };
  const first = flow(new Map());
  const nodes = nodesOf(first);
  const wrapped = nodes.some((node) => node._tag === 'Text' && node.exclusions.length > 0);
  const final = wrapped ? flow(new Map(nodes.map(seedOf))) : first;
  return { ...finishView(final), dpi };
};
