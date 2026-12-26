// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/page/getContentArea.ts, packages/layout/src/page/getWrapArea.ts,
//   packages/layout/src/steps/resolvePagination.ts

import * as Effect from 'effect/Effect';

import { type Resolver, resolveDynamicPage } from './dynamicContent.ts';
import { finishPage } from './finishPage.ts';
import type { Flow, FlowView } from './flow.ts';
import { layOutPage } from './layOutPage.ts';
import type { PreparedPage, Sheet } from './preparePage.ts';
import { restyleView } from './restyle.ts';
import {
  hasNextPage,
  placeFirstWhole,
  remainingWork,
  type Split,
  splitNodes,
} from './splitNodes.ts';

const withNextPage = Effect.fnUntraced(function* (sheet: Sheet, page: FlowView, split: Split) {
  if (!hasNextPage(split)) {
    return { split, next: undefined };
  }
  const root = restyleView({ ...page, children: split.next });
  const next = yield* layOutPage(sheet, root, undefined);

  return { split, next };
});

interface PageToSplit {
  readonly sheet: Sheet;
  readonly page: FlowView;
  readonly nodes: ReadonlyArray<Flow>;
  readonly height: number;
}

const splitWithProgress = Effect.fnUntraced(function* ({
  sheet,
  page,
  nodes,
  height: pageHeight,
}: PageToSplit) {
  const height = pageHeight - sheet.paddingBottom;
  const fullPageHeight = height - sheet.paddingTop;
  for (const mustPlaceFirst of [false, true]) {
    const split = splitNodes(nodes, { height, fullPageHeight, mustPlaceFirst });
    const attempt = yield* withNextPage(sheet, page, split);
    if (
      attempt.next === undefined ||
      remainingWork(split.next) < remainingWork(nodes) ||
      attempt.next.box.height < page.box.height
    ) {
      return attempt;
    }
  }
  return yield* withNextPage(sheet, page, placeFirstWhole(nodes));
});

const paginate = Effect.fnUntraced(function* <E>(
  resolver: Resolver<E>,
  { sheet, root }: PreparedPage,
  firstPageNumber: number,
) {
  const { height } = sheet;
  if (!sheet.wrap || height === undefined) {
    const only = yield* layOutPage(sheet, root, height);

    return [only];
  }
  const pages: Array<FlowView> = [];
  let remaining: FlowView | undefined = yield* layOutPage(sheet, root, undefined);
  while (remaining !== undefined) {
    const page: FlowView = remaining;
    const pageNumber = firstPageNumber + pages.length;
    const resolved = yield* resolveDynamicPage(
      { resolver, sheet, page: { _tag: 'Splitting', pageNumber } },
      page,
    );
    const { split, next } = yield* splitWithProgress({
      sheet,
      page: resolved,
      nodes: resolved.children,
      height,
    });
    for (const { _tag } of split.oversized) {
      yield* Effect.logWarning(
        `Node of type ${_tag.toLowerCase()} can't wrap between pages and it's bigger than available page height`,
      );
    }
    const current = yield* layOutPage(
      sheet,
      restyleView({ ...page, children: split.current }),
      height,
    );
    pages.push(current);
    remaining = next;
  }
  return pages;
});

export const paginateDocument = Effect.fnUntraced(function* <E>(
  resolver: Resolver<E>,
  prepared: ReadonlyArray<PreparedPage>,
) {
  const pages: Array<{
    readonly sheet: Sheet;
    readonly flow: FlowView;
    readonly subPageNumber: number;
    readonly subPageTotalPages: number;
  }> = [];
  for (const each of prepared) {
    const subPages = yield* paginate(resolver, each, pages.length + 1);
    for (const [index, flow] of subPages.entries()) {
      pages.push({
        sheet: each.sheet,
        flow,
        subPageNumber: index + 1,
        subPageTotalPages: subPages.length,
      });
    }
  }
  return yield* Effect.forEach(
    pages,
    ({ sheet, flow, subPageNumber, subPageTotalPages }, index) => {
      const page = {
        _tag: 'Final',
        pageNumber: index + 1,
        totalPages: pages.length,
        subPageNumber,
        subPageTotalPages,
      } as const;
      return resolveDynamicPage({ resolver, sheet, page }, flow).pipe(
        Effect.map((resolved) => finishPage(resolved, sheet.scope.container.dpi)),
      );
    },
    { concurrency: 1 },
  );
});
