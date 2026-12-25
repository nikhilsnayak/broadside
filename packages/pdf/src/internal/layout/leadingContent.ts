import * as Effect from 'effect/Effect';

import type { ResolvedStyle } from '../style/resolvedStyle.ts';
import { linesHeight } from '../text/placeLines.ts';
import { hasDynamic } from './dynamicContent.ts';
import type { Flow, FlowView } from './flow.ts';
import { layOutPage } from './layOutPage.ts';
import type { Sheet } from './preparePage.ts';
import { restyleView } from './restyle.ts';

const slack = 1;

interface Cut {
  readonly last: number;
  readonly inside: Cut | undefined;
}

export interface Remaining {
  readonly page: FlowView;
  readonly rest: { readonly of: FlowView; readonly cut: Cut } | undefined;
}

function isUnset(value: number | string | undefined) {
  return value === undefined || value === 'auto';
}

function isFixed({ placement }: Flow) {
  return placement._tag === 'Fixed';
}

function isOutOfFlow({ style }: Flow) {
  return style.position === 'absolute' || style.display === 'none';
}

function isAlwaysLaidOut(node: Flow) {
  return isFixed(node) || isOutOfFlow(node);
}

function isRow({ flexDirection }: ResolvedStyle) {
  return flexDirection === 'row';
}

function isPlainLength(length: number | string | undefined) {
  return isUnset(length) || (typeof length === 'number' && length >= 0);
}

function keepsItsHeight(style: ResolvedStyle, parent: ResolvedStyle) {
  return (
    [style.height, style.marginTop, style.marginBottom, style.rowGap].every(isPlainLength) &&
    style.marginTop !== 'auto' &&
    style.marginBottom !== 'auto' &&
    [
      style.top,
      style.bottom,
      style.minHeight,
      style.maxHeight,
      style.aspectRatio,
      isRow(parent) ? undefined : style.flexBasis,
      isRow(parent) ? undefined : style.flexGrow,
      isRow(parent) ? undefined : style.flexShrink,
    ].every((value) => value === undefined) &&
    (style.float === undefined || style.float === 'none') &&
    (style.flexWrap === undefined || style.flexWrap === 'nowrap') &&
    (style.flexDirection === undefined ||
      style.flexDirection === 'column' ||
      style.flexDirection === 'row')
  );
}

function stacks(node: Flow, parent: ResolvedStyle): boolean {
  const { style } = node;
  if (style.position === 'absolute') {
    return (
      [style.top, style.height, style.minHeight, style.maxHeight].every(isPlainLength) &&
      (isUnset(style.bottom) || (isFixed(node) && isUnset(style.top)))
    );
  }
  return (
    keepsItsHeight(style, parent) &&
    (node._tag !== 'View' || node.children.every((child) => stacks(child, style)))
  );
}

function isStretched(style: ResolvedStyle, parent: ResolvedStyle) {
  const align = isUnset(style.alignSelf) ? parent.alignItems : style.alignSelf;
  return (
    (align === undefined || align === 'stretch') &&
    style.marginLeft !== 'auto' &&
    style.marginRight !== 'auto'
  );
}

function addsOnlyHeights({ style, children }: FlowView) {
  const { borderBottomWidth, borderTopWidth, paddingBottom, paddingTop, rowGap } = style;
  return (
    [borderBottomWidth, borderTopWidth, paddingBottom, paddingTop, rowGap].every(
      (length) => !length,
    ) && children.every((child) => !child.style.marginTop && !child.style.marginBottom)
  );
}

function canCutInside(node: Flow, parent: ResolvedStyle): node is FlowView {
  const { style, placement } = node;
  return (
    node._tag === 'View' &&
    placement._tag === 'Flowing' &&
    placement.wrap &&
    isUnset(style.height) &&
    !isRow(style) &&
    (!isUnset(style.width) || isStretched(style, parent)) &&
    addsOnlyHeights(node)
  );
}

function heightOf(node: Flow) {
  return node._tag === 'Text' ? linesHeight(node.text.lines) : node.box.height;
}

function cutAfter(
  { children, style }: FlowView,
  height: number,
): { readonly cut: Cut | undefined; readonly height: number } {
  const lastFlowing = children.findLastIndex((child) => !isAlwaysLaidOut(child));
  let filled = 0;
  for (const [index, child] of children.entries()) {
    if (isOutOfFlow(child)) {
      continue;
    }
    const room = height - filled;
    if (heightOf(child) > room && canCutInside(child, style)) {
      const inside = cutAfter(child, room);
      filled += inside.height;
      if (inside.cut !== undefined) {
        return { cut: { last: index, inside: inside.cut }, height: filled };
      }
    } else {
      filled += heightOf(child);
    }
    if (filled > height && index < lastFlowing) {
      return { cut: { last: index, inside: undefined }, height: filled };
    }
  }
  return { cut: undefined, height: filled };
}

function leadingPart(view: FlowView, { last, inside }: Cut): FlowView {
  const children = view.children.flatMap((child, index) => {
    if (index === last && inside !== undefined && child._tag === 'View') {
      return [leadingPart(child, inside)];
    }
    return index <= last || isAlwaysLaidOut(child) ? [child] : [];
  });
  return { ...view, children };
}

function bottomOf(view: FlowView, { last, inside }: Cut): number {
  const child = view.children[last];
  if (child === undefined) {
    return 0;
  }
  const height =
    inside !== undefined && child._tag === 'View' ? bottomOf(child, inside) : child.box.height;
  return child.box.top + height;
}

function joinRest(leading: FlowView, whole: FlowView, { last, inside }: Cut): FlowView {
  const laterLeading = leading.children.slice(last + 1).values();
  const children = whole.children.map((child, index) => {
    const laid = leading.children[index];
    if (index === last && inside !== undefined && child._tag === 'View' && laid?._tag === 'View') {
      return joinRest(laid, child, inside);
    }
    if (index <= last) {
      return laid ?? child;
    }
    return isAlwaysLaidOut(child) ? (laterLeading.next().value ?? child) : child;
  });
  return { ...leading, children };
}

export function withRest(page: FlowView, rest: Remaining['rest']): FlowView {
  return rest === undefined ? page : joinRest(page, rest.of, rest.cut);
}

export function canLayOutInParts({ style, children }: FlowView) {
  return (
    !isRow(style) &&
    keepsItsHeight({ ...style, height: undefined }, style) &&
    children.every(
      (child) =>
        stacks(child, style) &&
        (!hasDynamic(child) || (isFixed(child) && child.style.position === 'absolute')),
    )
  );
}

export const layOutWhole = Effect.fnUntraced(function* (sheet: Sheet, page: FlowView) {
  const whole = yield* layOutPage(sheet, restyleView(page), undefined);

  return { page: whole, rest: undefined } satisfies Remaining;
});

export const layOutLeading = Effect.fnUntraced(function* (
  sheet: Sheet,
  page: FlowView,
  pageHeight: number,
) {
  const below = pageHeight + slack;
  for (let height = below; ; height *= 2) {
    const { cut } = cutAfter(page, height);
    if (cut === undefined) {
      break;
    }
    const leading = yield* layOutPage(sheet, restyleView(leadingPart(page, cut)), undefined);
    if (bottomOf(leading, cut) > below) {
      return { page: leading, rest: { of: page, cut } } satisfies Remaining;
    }
  }
  return yield* layOutWhole(sheet, page);
});
