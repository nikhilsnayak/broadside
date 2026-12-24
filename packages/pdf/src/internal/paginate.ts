// Ported from react-pdf's layout (packages/layout/src: steps/resolvePagination, node/shouldBreak,
// node/splitNode, node/getWrap, text/splitText, text/lineIndexAtHeight, page/getWrapArea and
// page/getContentArea), MIT License, Copyright (c) 2017-present Diego Muracciole.

import * as Effect from 'effect/Effect';

import type { PageNumbers } from '../Pdf.ts';
import type { Flow, FlowText, FlowView } from './float.ts';
import {
  finishPage,
  paragraphOf,
  relayout,
  restyle,
  restyleView,
  styled,
  type LaidPage,
  type Sheet,
  type Styled,
  type StyledText,
  type StyledView,
  type Typeset,
} from './layout.ts';
import type { Dynamic, Node, Phrase } from './tree.ts';

export interface Resolver<E> {
  readonly view: (
    dynamic: Dynamic,
    page: PageNumbers,
    sheet: Sheet,
  ) => Effect.Effect<ReadonlyArray<Node>, E>;
  readonly text: (
    dynamic: Dynamic,
    page: PageNumbers,
    sheet: Sheet,
  ) => Effect.Effect<ReadonlyArray<Phrase>, E>;
}

interface Laid {
  readonly sheet: Sheet;
  readonly flow: FlowView<Typeset>;
}

function layOut(sheet: Sheet, root: StyledView, height: number | undefined): Effect.Effect<Laid> {
  return relayout(sheet, root, height).pipe(Effect.map((flow) => ({ sheet, flow })));
}

type Item = Flow<Typeset>;

const safetyThreshold = 0.001;

function isFixed(node: Item) {
  return node.placement._tag === 'Fixed';
}

function allFixed(nodes: ReadonlyArray<Item>) {
  return nodes.every(isFixed);
}

function canWrap(node: Item) {
  return node.placement._tag === 'Flowing' && node.placement.wrap;
}

function tagOf(node: Item) {
  return node._tag.toLowerCase();
}

function moved(node: Item): Item {
  return node.placement._tag === 'Fixed'
    ? node
    : {
        ...node,
        placement: { ...node.placement, break: false, wrap: node._tag !== 'Image' },
      };
}

function furthestEnd(nodes: ReadonlyArray<Item>) {
  return nodes.length === 0 ? undefined : Math.max(...nodes.map(({ box }) => box.top + box.height));
}

function endOfPresence(child: Item, future: ReadonlyArray<Item>) {
  const ahead = child.placement._tag === 'Flowing' ? child.placement.minPresenceAhead : 0;
  const end = child.box.top + child.box.height + child.box.marginBottom + ahead;
  const furthest = furthestEnd(future.filter((node) => !isFixed(node)));
  return furthest === undefined ? end : Math.min(end, furthest);
}

function shouldBreak(
  child: Item,
  future: ReadonlyArray<Item>,
  height: number,
  previous: ReadonlyArray<Item>,
) {
  if (child.placement._tag === 'Fixed') {
    return false;
  }
  const shouldSplit = height < child.box.top + child.box.height;
  const improves = previous.some((node) => !isFixed(node));
  return (
    child.placement.break ||
    (shouldSplit && !canWrap(child)) ||
    (!shouldSplit && endOfPresence(child, future) > height && improves)
  );
}

function lineTop(lines: Typeset['lines'], index: number) {
  const first = lines[0];
  const last = lines.at(-1);
  if (first === undefined || last === undefined || index <= 0) {
    return 0;
  }
  const line = lines[index];
  return line === undefined ? last.box.y - first.box.y + last.box.height : line.box.y - first.box.y;
}

function lineIndexAtHeight(lines: Typeset['lines'], height: number) {
  for (let i = 0; i < lines.length; i++) {
    const bottom = lineTop(lines, i) + (lines[i]?.box.height ?? 0);
    if (bottom > height + safetyThreshold) {
      return i;
    }
  }
  return lines.length;
}

function lineBreak(node: FlowText<Typeset>, height: number, force: boolean) {
  const { orphans, widows } = node.lineBreaks;
  const count = node.text.lines.length;
  const sliced = lineIndexAtHeight(node.text.lines, height - node.box.top);
  if (force) {
    return Math.min(Math.max(sliced, 1), count);
  }
  if (sliced === 0) {
    return 0;
  }
  if (count < orphans) {
    return count;
  }
  if (sliced < orphans || count < orphans + widows) {
    return 0;
  }
  if (count === orphans + widows) {
    return orphans;
  }
  if (count - sliced < widows) {
    return count - widows;
  }
  return sliced;
}

function bottomless<N extends Item>(node: N): N {
  return {
    ...node,
    style: {
      ...node.style,
      marginBottom: 0,
      paddingBottom: 0,
      borderBottomWidth: 0,
      borderBottomLeftRadius: 0,
      borderBottomRightRadius: 0,
    },
    corners: { ...node.corners, bottomLeft: 0, bottomRight: 0 },
  };
}

function topless<N extends Item>(node: N): N {
  return {
    ...node,
    style: {
      ...node.style,
      marginTop: 0,
      paddingTop: 0,
      borderTopWidth: 0,
      borderTopLeftRadius: 0,
      borderTopRightRadius: 0,
    },
    corners: { ...node.corners, topLeft: 0, topRight: 0 },
  };
}

function splitText(node: FlowText<Typeset>, height: number, force: boolean) {
  const index = lineBreak(node, height, force);
  const { lines } = node.text;
  const current: FlowText<Typeset> = {
    ...bottomless(node),
    text: { ...node.text, lines: lines.slice(0, index) },
    split: true,
    exclusions: [],
  };
  const next: FlowText<Typeset> = {
    ...topless(node),
    text: { ...node.text, lines: lines.slice(index) },
    split: true,
    exclusions: [],
  };
  return [current, next] as const;
}

function splitView(
  node: FlowView<Typeset>,
  height: number,
  contentArea: number,
  force: boolean,
  warnings: Array<string>,
): readonly [FlowView<Typeset>, FlowView<Typeset>] {
  const top = node.box.top;
  const nextHeight = node.box.height - (height - top);
  const [current, next] = splitNodes(height - top, contentArea, node.children, force, warnings);
  const bottom = bottomless(node);
  const rest = topless(node);
  return [
    { ...bottom, style: { ...bottom.style, height: height - top }, children: current },
    {
      ...rest,
      style:
        node.style.height !== undefined && nextHeight
          ? { ...rest.style, height: nextHeight }
          : rest.style,
      children: next,
    },
  ];
}

function childrenOf(node: Item): ReadonlyArray<Item> {
  return node._tag === 'View' ? node.children : [];
}

function splitNodes(
  height: number,
  contentArea: number,
  nodes: ReadonlyArray<Item>,
  force: boolean,
  warnings: Array<string>,
): readonly [ReadonlyArray<Item>, ReadonlyArray<Item>] {
  const current: Array<Item> = [];
  const next: Array<Item> = [];
  for (const [i, child] of nodes.entries()) {
    const future = nodes.slice(i + 1);
    const futureFixed = future.filter(isFixed);
    const { top, height: nodeHeight } = child.box;
    if (isFixed(child)) {
      next.push(child);
      current.push(child);
      continue;
    }
    const forced = force && current.every(isFixed);
    if (height <= top) {
      if (forced) {
        current.push(child);
        next.push(...future);
        warnings.push(tagOf(child));
        break;
      }
      next.push(child);
      continue;
    }
    if (!(nodeHeight <= contentArea) && !canWrap(child)) {
      current.push(child);
      next.push(...future);
      warnings.push(tagOf(child));
      break;
    }
    if (!forced && shouldBreak(child, future, height, current)) {
      current.push(...futureFixed);
      next.push(moved(child), ...future);
      break;
    }
    if (height + safetyThreshold < top + nodeHeight) {
      if (!canWrap(child) || child._tag === 'Image') {
        current.push(child, ...futureFixed);
        next.push(...future);
        break;
      }
      const [currentChild, nextChild] =
        child._tag === 'Text'
          ? splitText(child, height, forced)
          : splitView(child, height, contentArea, forced, warnings);
      if (childrenOf(child).length > 0 && childrenOf(currentChild).length === 0) {
        if (allFixed(current) || forced) {
          current.push(child, ...futureFixed);
          next.push(...future);
        } else {
          current.push(...futureFixed);
          next.push(child, ...future);
        }
        break;
      }
      current.push(currentChild);
      next.push(nextChild);
      continue;
    }
    current.push(child);
  }
  return [current, next];
}

function sizeOf(nodes: ReadonlyArray<Item>): number {
  return nodes.reduce((total, node) => {
    if (node.placement._tag === 'Fixed') {
      return total;
    }
    const held =
      node._tag === 'View'
        ? sizeOf(node.children)
        : node._tag === 'Text'
          ? node.text.lines.length
          : 0;
    return total + 1 + held + Number(node.placement.break) + Number(!node.placement.wrap);
  }, 0);
}

interface Split {
  readonly current: ReadonlyArray<Item>;
  readonly next: ReadonlyArray<Item>;
  readonly warnings: ReadonlyArray<string>;
}

function attempt(
  height: number,
  contentArea: number,
  nodes: ReadonlyArray<Item>,
  force: boolean,
): Split {
  const warnings: Array<string> = [];
  const [current, next] = splitNodes(height, contentArea, nodes, force, warnings);
  return { current, next, warnings };
}

function whole(nodes: ReadonlyArray<Item>): Split {
  const index = nodes.findIndex((node) => !isFixed(node));
  const child = nodes[index];
  return child === undefined
    ? { current: nodes, next: [], warnings: [] }
    : {
        current: nodes.filter((node, i) => i <= index || isFixed(node)),
        next: nodes.filter((node, i) => i > index || isFixed(node)),
        warnings: [tagOf(child)],
      };
}

function finished({ next }: Split) {
  return next.length === 0 || allFixed(next);
}

function isDynamic(node: Item): boolean {
  return node._tag !== 'Image' && (node.dynamic !== undefined || childrenOf(node).some(isDynamic));
}

function resolveText<E>(
  sheet: Sheet,
  resolver: Resolver<E>,
  page: PageNumbers,
  node: StyledText,
  dynamic: Dynamic,
): Effect.Effect<Styled, E> {
  return resolver.text(dynamic, page, sheet).pipe(
    Effect.map((children) => ({
      ...node,
      paragraph: paragraphOf(sheet.scope, node.paragraph.hyphenation, children, node.style),
      typeset: undefined,
    })),
  );
}

function resolveView<E>(
  sheet: Sheet,
  resolver: Resolver<E>,
  page: PageNumbers,
  node: StyledView,
): Effect.Effect<StyledView, E> {
  const resolved: Effect.Effect<ReadonlyArray<Styled>, E> = node.dynamic === undefined
    ? Effect.succeed(node.children)
    : resolver
        .view(node.dynamic, page, sheet)
        .pipe(Effect.map((nodes) => nodes.map((child) => styled(sheet.scope, child, node.style))));
  return resolved.pipe(
    Effect.flatMap((children) =>
      Effect.forEach(children, (child) => resolveNode(sheet, resolver, page, child), {
        concurrency: 1,
      }),
    ),
    Effect.map((children) => ({ ...node, children })),
  );
}

function resolveNode<E>(
  sheet: Sheet,
  resolver: Resolver<E>,
  page: PageNumbers,
  node: Styled,
): Effect.Effect<Styled, E> {
  switch (node._tag) {
    case 'View':
      return resolveView(sheet, resolver, page, node);
    case 'Text':
      return node.dynamic === undefined
        ? Effect.succeed(node)
        : resolveText(sheet, resolver, page, node, node.dynamic);
    case 'Image':
      return Effect.succeed(node);
  }
}

const resolveDynamicPage = Effect.fnUntraced(function* <E>(
  resolver: Resolver<E>,
  page: PageNumbers,
  { sheet, flow }: Laid,
) {
  if (!isDynamic(flow)) {
    return { sheet, flow };
  }
  const root = yield* resolveView(sheet, resolver, page, restyleView(flow));

  return yield* layOut(sheet, root, flow.box.height);
});

function withChildren(page: FlowView<Typeset>, children: ReadonlyArray<Item>): StyledView {
  return {
    ...restyleView({ ...page, children: [] }),
    children: children.map(restyle),
  };
}

interface LaidSplit {
  readonly split: Split;
  readonly next: Laid | undefined;
}

const splitPage = Effect.fnUntraced(function* <E>(
  resolver: Resolver<E>,
  page: Laid,
  height: number,
  pageNumber: number,
) {
  const { sheet } = page;
  const resolved = yield* resolveDynamicPage(resolver, { _tag: 'Splitting', pageNumber }, page);
  const nodes = resolved.flow.children;
  const wrapArea = height - sheet.paddingBottom;
  const contentArea = wrapArea - sheet.paddingTop;
  const laidOut = (split: Split): Effect.Effect<LaidSplit> =>
    finished(split)
      ? Effect.succeed({ split, next: undefined })
      : layOut(sheet, withChildren(page.flow, split.next), undefined).pipe(
          Effect.map((next) => ({
            split,
            next,
          })),
        );
  const progresses = ({ split, next }: LaidSplit) =>
    next === undefined ||
    sizeOf(split.next) < sizeOf(nodes) ||
    next.flow.box.height < page.flow.box.height;
  const choose = Effect.gen(function* () {
    const normal = yield* laidOut(attempt(wrapArea, contentArea, nodes, false));
    if (progresses(normal)) {
      return normal;
    }
    const forced = yield* laidOut(attempt(wrapArea, contentArea, nodes, true));
    if (progresses(forced)) {
      return forced;
    }
    return yield* laidOut(whole(nodes));
  });
  const chosen = yield* choose;
  for (const tag of chosen.split.warnings) {
    yield* Effect.logWarning(
      `Node of type ${tag} can't wrap between pages and it's bigger than available page height`,
    );
  }
  const current = yield* layOut(sheet, withChildren(page.flow, chosen.split.current), height);

  return [current, chosen.next] as const;
});

const paginate = Effect.fnUntraced(function* <E>(
  resolver: Resolver<E>,
  { sheet, root }: Prepared,
  pageNumber: number,
) {
  if (!sheet.wrap || sheet.height === undefined) {
    const only = yield* layOut(sheet, root, sheet.height);

    return [only];
  }
  const pages: Array<Laid> = [];
  let next: Laid | undefined = yield* layOut(sheet, root, undefined);
  while (next !== undefined) {
    const [current, rest]: readonly [Laid, Laid | undefined] = yield* splitPage(
      resolver,
      next,
      sheet.height,
      pageNumber + pages.length,
    );
    pages.push(current);
    next = rest;
  }
  return pages;
});

export interface Prepared {
  readonly sheet: Sheet;
  readonly root: StyledView;
}

export const paginateDocument = Effect.fnUntraced(function* <E>(
  resolver: Resolver<E>,
  prepared: ReadonlyArray<Prepared>,
) {
  const pages: Array<{ readonly page: Laid; readonly sub: number; readonly subTotal: number }> = [];
  for (const each of prepared) {
    const subpages = yield* paginate(resolver, each, pages.length + 1);
    for (const [sub, page] of subpages.entries()) {
      pages.push({ page, sub, subTotal: subpages.length });
    }
  }
  return yield* Effect.forEach(
    pages,
    ({ page, sub, subTotal }, index) =>
      resolveDynamicPage(
        resolver,
        {
          _tag: 'Final',
          pageNumber: index + 1,
          totalPages: pages.length,
          subPageNumber: sub + 1,
          subPageTotalPages: subTotal,
        },
        page,
      ).pipe(Effect.map(({ sheet, flow }): LaidPage => finishPage(sheet, flow))),
    { concurrency: 1 },
  );
});
