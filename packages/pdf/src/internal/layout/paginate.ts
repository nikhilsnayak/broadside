// Ported from react-pdf's layout (packages/layout/src: steps/resolvePagination, node/shouldBreak,
// node/splitNode, node/getWrap, text/splitText, text/lineIndexAtHeight, page/getWrapArea and
// page/getContentArea), MIT License, Copyright (c) 2017-present Diego Muracciole.

import * as Effect from 'effect/Effect';

import { type Laid, type Resolver, resolveDynamicPage, layOut } from './dynamicContent.ts';
import { finishPage } from './finishPage.ts';
import { type FlowView, restyleView, restyle } from './flow.ts';
import type { LaidPage } from './laid.ts';
import type { Sheet } from './preparePage.ts';
import { type Item, type Split, finished, sizeOf, attempt, whole } from './splitNodes.ts';
import type { StyledView } from './styled.ts';
import type { Typeset } from './textParagraph.ts';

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
