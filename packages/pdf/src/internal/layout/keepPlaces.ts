import { isSet, type ResolvedStyle } from '../style/resolvedStyle.ts';
import { fixedPercent, numberOrZero } from '../style/units.ts';
import { type Box, contentArea } from './box.ts';
import { hasDynamic } from './dynamicContent.ts';
import { type Flow, type FlowView, isFloating, isInFlow, isRowStyle, isWrapping } from './flow.ts';
import { hasOwnHeight, withRatioFixed } from './pageCut.ts';

const rounding = 0.01;
const lineSlack = 0.001;

function widthKept(node: Flow, isLineOpen: boolean): ResolvedStyle {
  const { style, box } = node;
  const isSizedByContent =
    !isSet(style.width) &&
    !isSet(style.flexBasis) &&
    !style.flexGrow &&
    style.aspectRatio === undefined;
  return isLineOpen && isSizedByContent && hasDynamic(node)
    ? { width: undefined, minWidth: box.width }
    : { width: box.width, minWidth: undefined, maxWidth: undefined };
}

function withSizeKept(node: Flow, isLineOpen: boolean): ResolvedStyle {
  const { box } = node;
  return {
    ...withRatioFixed(node),
    ...widthKept(node, isLineOpen),
    paddingTop: box.paddingTop,
    paddingRight: box.paddingRight,
    paddingBottom: box.paddingBottom,
    paddingLeft: box.paddingLeft,
  };
}

function withPlaceKept(node: Flow, isLineOpen: boolean): ResolvedStyle {
  const { style, box } = node;
  return {
    ...withSizeKept(node, isLineOpen),
    left: undefined,
    right: undefined,
    marginTop: style.marginTop === 'auto' ? 'auto' : box.marginTop,
    marginBottom: style.marginBottom === 'auto' ? 'auto' : box.marginBottom,
  };
}

function withOffsetResolved(node: Flow, width: number): Flow {
  const { left, right, position } = node.style;
  if (position === 'absolute' || (!isSet(left) && !isSet(right))) {
    return node;
  }
  const offset = isSet(left)
    ? numberOrZero(fixedPercent(left, width))
    : -numberOrZero(fixedPercent(right, width));
  const kept = position === 'static' ? undefined : offset;
  return { ...node, style: { ...node.style, left: kept, right: undefined } };
}

function leftInLine({ style, box }: Flow, isReversed: boolean) {
  const offset = numberOrZero(style.left);
  return isReversed ? box.left + offset : box.left - offset;
}

export function linesOf(nodes: ReadonlyArray<Flow>, style: ResolvedStyle) {
  if (!isWrapping(style)) {
    return [nodes];
  }
  const isReversed = style.flexDirection === 'row-reverse';
  const lines: Array<Array<Flow>> = [[]];
  let previous: Flow | undefined;
  for (const node of nodes) {
    if (isInFlow(node)) {
      const [before, after] = isReversed ? [node, previous] : [previous, node];
      const startsLine =
        before !== undefined &&
        after !== undefined &&
        leftInLine(after, isReversed) - after.box.marginLeft <
          leftInLine(before, isReversed) + before.box.width + before.box.marginRight - rounding;
      if (startsLine) {
        lines.push([]);
      }
      previous = node;
    }
    lines.at(-1)?.push(node);
  }
  return lines;
}

function withSideKept({ style, box }: Flow, parent: Box): ResolvedStyle {
  const isPlacedByRow =
    style.position === 'absolute' &&
    !isSet(style.left) &&
    !isSet(style.right) &&
    !isFloating({ style });
  return isPlacedByRow
    ? { ...style, left: box.left - box.marginLeft - parent.borderLeftWidth }
    : style;
}

function stylesAcross({ style, box, children }: FlowView): ReadonlyArray<ResolvedStyle> {
  const content = contentArea(box);
  const isReversed = style.flexDirection === 'row-reverse';
  const [before, after] = isReversed
    ? (['marginRight', 'marginLeft'] as const)
    : (['marginLeft', 'marginRight'] as const);
  const startOf = (node: Flow) =>
    isReversed
      ? content.left + content.width - leftInLine(node, isReversed) - node.box.width
      : leftInLine(node, isReversed) - content.left;
  const nodes = children.map((child) => withOffsetResolved(child, content.width));
  const styles = new Map<Flow, ResolvedStyle>();
  for (const line of linesOf(nodes, style)) {
    const inFlow = line.filter(isInFlow);
    let end = 0;
    for (const [index, node] of inFlow.entries()) {
      const start = startOf(node);
      const gap = start - end;
      end = start + node.box.width;
      const isLineEnd = isWrapping(style) && index === inFlow.length - 1;
      const overlap = Math.min(0, node.box[after]);
      const kept = withPlaceKept(node, !isWrapping(style));
      styles.set(node, {
        ...kept,
        left: node.style.left,
        [before]: gap,
        [after]: isLineEnd ? Math.max(overlap, content.width - end) - lineSlack : 0,
        flexBasis: undefined,
        flexGrow: 0,
        flexShrink: kept.width === undefined ? 1 : 0,
      });
    }
  }
  return nodes.map((node) => styles.get(node) ?? withSideKept(node, box));
}

function isRendered(node: Flow) {
  return node._tag !== 'Image' && node.dynamic !== undefined;
}

function stylesDown(
  { style, box, children }: FlowView,
  isOpen: boolean,
): ReadonlyArray<ResolvedStyle> {
  const { left } = contentArea(box);
  return children.map((child) =>
    isInFlow(child) && !isRendered(child)
      ? {
          ...withPlaceKept(child, isOpen || isAsWideAsContent(child.style, style)),
          marginLeft: child.box.left - left,
          marginRight: 0,
          alignSelf: 'flex-start',
        }
      : child.style,
  );
}

function withAllPlacesKept(view: FlowView, isOpen: boolean): FlowView {
  const { style } = view;
  const isRow = isRowStyle(style);
  if (!isRow && isWrapping(style)) {
    return view;
  }
  const styles = isRow ? stylesAcross(view) : stylesDown(view, isOpen);
  return {
    ...view,
    style: isRow ? { ...style, justifyContent: 'flex-start', columnGap: 0 } : style,
    children: view.children.map((child, index) => {
      const kept = { ...child, style: styles[index] ?? child.style };
      return kept._tag === 'View' && isInFlow(child) && !isRendered(child)
        ? withAllPlacesKept(kept, !isSet(kept.style.width))
        : kept;
    }),
  };
}

function isAsWideAsContent(style: ResolvedStyle, parent: ResolvedStyle) {
  if (isSet(style.width)) {
    return false;
  }
  if (style.position === 'absolute') {
    return !isSet(style.left) || !isSet(style.right);
  }
  if (isRowStyle(parent)) {
    return false;
  }
  const isAligned = style.alignSelf !== undefined && style.alignSelf !== 'auto';
  const alignment = (isAligned ? style.alignSelf : parent.alignItems) ?? 'stretch';
  return alignment !== 'stretch' || style.marginLeft === 'auto' || style.marginRight === 'auto';
}

export function withTopsKept(view: FlowView): FlowView {
  const { style, box, children } = view;
  const isSpread = isSet(style.justifyContent) && style.justifyContent !== 'flex-start';
  const isPlain =
    style.flexDirection !== 'column-reverse' && !isRowStyle(style) && !isWrapping(style);
  const inFlow = children.filter(isInFlow);
  const isRepeated = inFlow.some(({ placement }) => placement._tag === 'Fixed');
  const [first] = inFlow;
  if (!isSpread || !isPlain || isRepeated || view.dynamic !== undefined || first === undefined) {
    return view;
  }
  const startOf = (node: Flow) => node.box.top - node.box.marginTop - (node.clearance?.extra ?? 0);
  const endOf = (node: Flow) => node.box.top + node.box.height + node.box.marginBottom;
  const lead = startOf(first) - contentArea(box).top;
  const last = inFlow.at(-1) ?? first;
  const content = contentArea(box);
  const isFilled =
    Math.abs(lead) < rounding && Math.abs(content.top + content.height - endOf(last)) < rounding;
  if (!hasOwnHeight(view) && !isFilled) {
    return view;
  }
  const paddingTop = box.paddingTop + Math.max(0, lead);
  const following = new Map(inFlow.map((node, index) => [node, inFlow[index + 1]]));
  return {
    ...view,
    style: { ...style, paddingTop, justifyContent: 'flex-start' },
    box: { ...box, paddingTop },
    children: children.map((child) => {
      const next = following.get(child);
      const space =
        next === undefined ? 0 : startOf(next) - endOf(child) - numberOrZero(style.rowGap);
      const marginTop = child.box.marginTop + (child === first ? Math.min(0, lead) : 0);
      const marginBottom = child.box.marginBottom + space;
      return isInFlow(child)
        ? {
            ...child,
            style: { ...child.style, marginTop, marginBottom },
            box: { ...child.box, marginTop, marginBottom },
          }
        : child;
    }),
  };
}

export function withPlacesKept(view: FlowView, parent: ResolvedStyle): FlowView {
  if (isAsWideAsContent(view.style, parent)) {
    const kept = withAllPlacesKept(view, true);
    return { ...kept, style: withSizeKept(kept, true) };
  }
  return isRowStyle(view.style) ? withAllPlacesKept(view, false) : view;
}
