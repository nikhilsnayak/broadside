// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/page/getContentArea.ts, packages/layout/src/page/getWrapArea.ts,
//   packages/layout/src/steps/resolvePagination.ts

import * as Effect from 'effect/Effect';

import { type Resolver, resolveDynamicPage } from './dynamicContent.ts';
import { finishPage } from './finishPage.ts';
import type { Flow, FlowView } from './flow.ts';
import { layOutPage } from './layOutPage.ts';
import {
  canLayOutInParts,
  keepsDynamicHeights,
  layOutLeading,
  layOutWhole,
  type Remaining,
  withRest,
} from './leadingContent.ts';
import type { PreparedPage, Sheet } from './preparePage.ts';
import { restyleView } from './restyle.ts';
import { hasNextPage, placeFirstWhole, remainingWork, splitNodes } from './splitNodes.ts';

interface PageToSplit {
  readonly sheet: Sheet;
  readonly remaining: Remaining;
  readonly nodes: ReadonlyArray<Flow>;
  readonly height: number;
  readonly inParts: boolean;
}

const splitWithProgress = Effect.fnUntraced(function* ({
  sheet,
  remaining: { page, rest },
  nodes,
  height: pageHeight,
  inParts,
}: PageToSplit) {
  const height = pageHeight - sheet.paddingBottom;
  const fullPageHeight = height - sheet.paddingTop;
  for (const mustPlaceFirst of [false, true]) {
    const split = splitNodes(nodes, { height, fullPageHeight, mustPlaceFirst });
    if (!hasNextPage(split)) {
      return { split, next: undefined };
    }
    const nextPage = { ...page, children: split.next };
    const hasLessWork = remainingWork(split.next) < remainingWork(nodes);
    const next = yield* hasLessWork && inParts
      ? layOutLeading(sheet, nextPage, height)
      : layOutWhole(sheet, nextPage);
    if (hasLessWork) {
      return { split, next };
    }
    const whole = yield* rest === undefined
      ? Effect.succeed({ page, rest })
      : layOutWhole(sheet, { ...page, children: nodes });
    if (next.page.box.height < whole.page.box.height) {
      return { split, next };
    }
  }
  const split = placeFirstWhole(nodes);
  if (!hasNextPage(split)) {
    return { split, next: undefined };
  }
  const next = yield* layOutWhole(sheet, { ...page, children: split.next });

  return { split, next };
});

const paginate = Effect.fnUntraced(function* <E>(
  resolver: Resolver<E>,
  { sheet, root }: PreparedPage,
  firstPageNumber: number,
) {
  const { height } = sheet;
  if (!sheet.wrap || height === undefined) {
    const first = yield* layOutPage(sheet, root, height);
    const only = yield* layOutPage(sheet, restyleView(first), height);

    return [only];
  }
  const pages: Array<FlowView> = [];
  const whole = yield* layOutPage(sheet, root, undefined);
  let inParts = canLayOutInParts(whole);
  let remaining: Remaining | undefined = { page: whole, rest: undefined };
  while (remaining !== undefined) {
    const pageNumber = firstPageNumber + pages.length;
    const context = { resolver, sheet, page: { _tag: 'Splitting', pageNumber } } as const;
    let unsplit: Remaining = remaining;
    let resolved = yield* resolveDynamicPage(context, unsplit.page);
    if (unsplit.rest !== undefined && !keepsDynamicHeights(unsplit.page, resolved)) {
      inParts = false;
      unsplit = yield* layOutWhole(sheet, withRest(unsplit.page, unsplit.rest));
      resolved = yield* resolveDynamicPage(context, unsplit.page);
    }
    const { page } = unsplit;
    const { split, next } = yield* splitWithProgress({
      sheet,
      remaining: { page: resolved, rest: unsplit.rest },
      nodes: withRest(resolved, unsplit.rest).children,
      height,
      inParts,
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
