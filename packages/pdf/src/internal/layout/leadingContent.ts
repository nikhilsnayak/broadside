import * as Effect from 'effect/Effect';

import { isSet, type ResolvedStyle } from '../style/resolvedStyle.ts';
import { hasDynamic } from './dynamicContent.ts';
import type { Flow, FlowView } from './flow.ts';
import { layOutPage } from './layOutPage.ts';
import { heightsRepeatedAfter } from './pageCut.ts';
import type { Sheet } from './preparePage.ts';
import { restyleView } from './restyle.ts';
import { heightOf as textHeight } from './textParagraph.ts';

const slack = 1;
const tie = 0.01;
const rounding = 0.001;

interface Cut {
  readonly last: number;
  readonly inside: Cut | undefined;
}

export interface Remaining {
  readonly page: FlowView;
  readonly rest: { readonly of: FlowView; readonly cut: Cut } | undefined;
}

function isFixed({ placement }: Flow) {
  return placement._tag === 'Fixed';
}

function wraps({ placement }: Flow) {
  return placement._tag === 'Flowing' && placement.wrap;
}

function isAbsolute({ style }: Flow) {
  return style.position === 'absolute';
}

function isRow({ flexDirection }: ResolvedStyle) {
  return flexDirection === 'row';
}

function isPlainLength(length: number | string | undefined) {
  return !isSet(length) || (typeof length === 'number' && length >= 0);
}

function isPlainColumn(style: ResolvedStyle) {
  return !isRow(style) && style.justifyContent === undefined && style.alignItems === undefined;
}

function keepsItsHeight(style: ResolvedStyle, parent: ResolvedStyle) {
  const { flexDirection, float } = style;
  const inColumn = isRow(parent) ? [] : [style.flexBasis, style.flexGrow, style.flexShrink];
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
      ...inColumn,
    ].every((value) => value === undefined) &&
    (float === undefined || float === 'none') &&
    (style.flexWrap === undefined || style.flexWrap === 'nowrap') &&
    (flexDirection === undefined || flexDirection === 'column' || flexDirection === 'row')
  );
}

function stacks(node: Flow, parent: ResolvedStyle): boolean {
  const { style } = node;
  if (isAbsolute(node)) {
    return (
      isFixed(node) &&
      [style.top, style.height, style.minHeight, style.maxHeight].every(isPlainLength) &&
      (!isSet(style.top) || !isSet(style.bottom))
    );
  }
  return (
    keepsItsHeight(style, parent) &&
    (node._tag !== 'View' || node.children.every((child) => stacks(child, style)))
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

function canCutInside(node: Flow): node is FlowView {
  const { style } = node;
  return (
    node._tag === 'View' &&
    wraps(node) &&
    [style.height, style.width, style.alignSelf].every((value) => value === undefined) &&
    style.marginLeft !== 'auto' &&
    style.marginRight !== 'auto' &&
    isPlainColumn(style) &&
    addsOnlyHeights(node)
  );
}

function heightOf(node: Flow) {
  return node._tag === 'Text' ? textHeight(node.text) : node.box.height;
}

function cutAfter(
  { children }: FlowView,
  height: number,
): { readonly cut: Cut | undefined; readonly height: number } {
  const lastFlowing = children.findLastIndex((child) => !isFixed(child));
  let filled = 0;
  for (const [index, child] of children.entries()) {
    if (isAbsolute(child)) {
      continue;
    }
    const room = height - filled;
    if (heightOf(child) > room && canCutInside(child)) {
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
    return index <= last || isFixed(child) ? [child] : [];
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

function heightOfAll(children: ReadonlyArray<Flow>) {
  return children.reduce(
    (total, child) => (isAbsolute(child) ? total : total + heightOf(child)),
    0,
  );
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
    return isFixed(child) ? (laterLeading.next().value ?? child) : child;
  });
  const height = leading.box.height + heightOfAll(children) - heightOfAll(leading.children);
  return { ...leading, box: { ...leading.box, height }, children };
}

export function withRest(page: FlowView, rest: Remaining['rest']): FlowView {
  return rest === undefined ? page : joinRest(page, rest.of, rest.cut);
}

export function canLayOutInParts({ style, children }: FlowView) {
  return (
    isPlainColumn(style) &&
    keepsItsHeight({ ...style, height: undefined }, style) &&
    children.every((child) => stacks(child, style) && (isFixed(child) || !hasDynamic(child)))
  );
}

export function keepsDynamicHeights(page: FlowView, resolved: FlowView) {
  return page.children.every(
    (child, index) =>
      isAbsolute(child) ||
      !hasDynamic(child) ||
      Math.abs(child.box.height - (resolved.children[index]?.box.height ?? 0)) < rounding,
  );
}

function edgesOf(node: Flow): ReadonlyArray<number> {
  const { box, placement } = node;
  const bottom = box.top + box.height;
  const ahead = placement._tag === 'Flowing' ? placement.minPresenceAhead : 0;
  const { lines, top } = node._tag === 'Text' ? node.text : { lines: [], top: 0 };
  return [
    box.top,
    bottom,
    bottom + box.marginBottom + ahead,
    ...lines.map((line) => box.top + line.box.y - top + line.box.height),
  ];
}

function splitsTheSameWhenRounded(
  view: FlowView,
  pageHeight: number,
  wholePageHeight: number,
): boolean {
  const repeated = heightsRepeatedAfter(view.children, view.style, wholePageHeight);
  return view.children.every((child, index) => {
    if (isFixed(child)) {
      return true;
    }
    const height = pageHeight - (repeated[index] ?? 0);
    const fullPageHeight = wholePageHeight - (repeated[index] ?? 0);
    const { top, height: ownHeight } = child.box;
    if (
      Math.abs(ownHeight - fullPageHeight) < tie ||
      edgesOf(child).some((edge) => Math.abs(edge - height) < tie)
    ) {
      return false;
    }
    if (child._tag !== 'View' || !wraps(child) || top > height || top + ownHeight < height) {
      return true;
    }
    return (
      view.children.slice(0, index).every(isAbsolute) &&
      !isSet(child.style.height) &&
      isPlainColumn(child.style) &&
      splitsTheSameWhenRounded(child, height - top, fullPageHeight)
    );
  });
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
      const isExact =
        !leading.children.some(hasDynamic) ||
        splitsTheSameWhenRounded(leading, pageHeight, pageHeight - sheet.paddingTop);
      if (!isExact) {
        break;
      }
      return { page: leading, rest: { of: page, cut } } satisfies Remaining;
    }
  }
  return yield* layOutWhole(sheet, page);
});
