import { hasAutoHeight, isSet, type ResolvedStyle } from '../style/resolvedStyle.ts';
import { fixedPercent, numberOrZero, percent } from '../style/units.ts';
import { contentArea } from './box.ts';
import { type Flow, type FlowView, isFloating, isRowStyle } from './flow.ts';

type Length = number | string | undefined;

export function isPercent(length: Length) {
  return typeof length === 'string' && percent(length) !== undefined;
}

export function isPlaced({ style, placement }: Flow) {
  return style.position === 'absolute' && placement._tag !== 'Fixed';
}

export function isStretched({ style }: Flow) {
  return isSet(style.top) && isSet(style.bottom) && hasAutoHeight(style);
}

function resolvedLimits(node: Flow, whole: number): ResolvedStyle {
  const { style, box } = node;
  const isCapped = isPlaced(node) && style.maxHeight === '100%';
  const minHeight = numberOrZero(fixedPercent(style.minHeight, whole));
  const maxHeight = numberOrZero(fixedPercent(style.maxHeight, whole));
  return {
    ...(isPercent(style.height) ? { height: box.height } : {}),
    ...(isPercent(style.minHeight) ? { minHeight: Math.min(box.height, minHeight) } : {}),
    ...(isPercent(style.maxHeight) && !isCapped
      ? { maxHeight: Math.max(box.height, maxHeight) }
      : {}),
  };
}

export function topOf({ box }: Flow, parent: FlowView) {
  return box.top - box.marginTop - parent.box.borderTopWidth;
}

function placedStyle(child: Flow, parent: FlowView): ResolvedStyle {
  const { style, box } = child;
  const end = box.top + box.height + box.marginBottom;
  const isHeld = child.pinned?.height !== undefined;
  const followsParent = !isHeld && isPercent(style.height) && box.height <= parent.box.height;
  if (isFloating(child) && !followsParent) {
    const height = isHeld || isStretched(child) ? box.height : style.height;
    return { marginTop: box.marginTop, top: topOf(child, parent), bottom: undefined, height };
  }
  return {
    marginTop: box.marginTop,
    ...(followsParent ? { height: undefined } : {}),
    ...(followsParent || isSet(style.top) || !isSet(style.bottom)
      ? { top: topOf(child, parent) }
      : {}),
    ...(followsParent || isSet(style.bottom)
      ? { bottom: parent.box.height - parent.box.borderBottomWidth - end }
      : {}),
  };
}

function offsetStyle({ style }: Flow, parent: FlowView): ResolvedStyle {
  const whole = isSet(parent.style.height) ? contentArea(parent.box).height : 0;
  return {
    ...(isPercent(style.top) ? { top: numberOrZero(fixedPercent(style.top, whole)) } : {}),
    ...(isPercent(style.bottom) ? { bottom: numberOrZero(fixedPercent(style.bottom, whole)) } : {}),
  };
}

export function withRowGapResolved({ style, box }: FlowView): ResolvedStyle {
  return isPercent(style.rowGap) && isSet(style.height)
    ? { ...style, rowGap: fixedPercent(style.rowGap, contentArea(box).height) }
    : style;
}

export type Parent = Pick<FlowView, 'style'>;

export function withBasisKept<Node extends Flow>(node: Node, parent: Parent): Node {
  const { style, box, placement } = node;
  const { flexBasis } = style;
  if (!isSet(flexBasis) || placement._tag === 'Fixed' || style.position === 'absolute') {
    return node;
  }
  const withBasis = (kept: ResolvedStyle): Node => ({ ...node, style: { ...style, ...kept } });
  if (isRowStyle(parent.style)) {
    return withBasis({ flexBasis: undefined, width: box.width });
  }
  if (!hasAutoHeight(parent.style)) {
    return withBasis({ flexBasis: box.height });
  }
  return withBasis({ flexBasis: undefined });
}

function anchored(child: Flow, parent: FlowView): Flow {
  if (child.placement._tag === 'Fixed') {
    return child;
  }
  const { style } = child;
  return {
    ...child,
    style: {
      ...style,
      ...resolvedLimits(child, contentArea(parent.box).height),
      ...(isPlaced(child) ? placedStyle(child, parent) : offsetStyle(child, parent)),
    },
  };
}

export function anchorChildren(parent: FlowView): ReadonlyArray<Flow> {
  return parent.children.map((child) => anchored(withBasisKept(child, parent), parent));
}

export function keepAnchored(children: ReadonlyArray<Flow>, parent: FlowView): ReadonlyArray<Flow> {
  return children.map((child) => {
    const { style, box } = child;
    if (!isPlaced(child) || !isSet(style.bottom)) {
      return child;
    }
    return {
      ...child,
      style: {
        ...style,
        top: topOf(child, parent),
        bottom: undefined,
        height: isStretched(child) ? box.height : style.height,
      },
    };
  });
}

export function raiseAnchored(
  child: Flow,
  { start, repeated }: { readonly start: number; readonly repeated: number },
): Flow {
  const { box, style } = child;
  const before = box.top - box.marginTop;
  if (box.top - start >= Math.min(box.top, repeated)) {
    return isSet(style.top) ? { ...child, style: { ...style, top: before - start } } : child;
  }
  const height = isStretched(child) ? { height: box.height, maxHeight: '100%' } : {};
  return {
    ...child,
    style: { ...style, ...height, top: Math.min(before, repeated), bottom: undefined },
  };
}
