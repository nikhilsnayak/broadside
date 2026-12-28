// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/page/getContentArea.ts, packages/layout/src/page/getWrapArea.ts,
//   packages/layout/src/steps/resolvePagination.ts

import * as Effect from 'effect/Effect';

import { type Resolver, resolveDynamicPage } from '../dynamicContent.ts';
import { finishPage } from '../finishPage.ts';
import type { Flow, FlowView } from '../flow.ts';
import { layOutPage } from '../layOutPage.ts';
import type { PreparedPage, Sheet } from '../preparePage.ts';
import { restyleView } from '../restyle.ts';
import { rounding } from '../rounding.ts';
import { withBasisKept } from './anchor.ts';
import { withPlacesKept } from './keepPlaces.ts';
import {
  canLayOutInParts,
  keepsDynamicHeights,
  layOutLeading,
  layOutWhole,
  type Remaining,
  withRest,
} from './leadingContent.ts';
import { placeFirstWhole, remainingWork } from './progress.ts';
import { hasNextPage } from './split.ts';
import { splitChildren } from './splitChildren.ts';
import { unstretchAtPageEnd } from './unstretch.ts';

interface LeastLeft {
  readonly work: number;
  readonly height: number;
}

type LayingOut = 'inParts' | 'whole';

interface PageToSplit {
  readonly sheet: Sheet;
  readonly remaining: Remaining;
  readonly nodes: ReadonlyArray<Flow>;
  readonly height: number;
  readonly layingOut: LayingOut;
  readonly least: LeastLeft;
}

const splitWithProgress = Effect.fnUntraced(function* ({
  sheet,
  remaining: { page: uncut, rest },
  nodes: stretched,
  height: pageHeight,
  layingOut,
  least,
}: PageToSplit) {
  const height = pageHeight - sheet.paddingBottom;
  const fullPageHeight = height - sheet.paddingTop;
  const growing = { ...uncut, style: { ...uncut.style, height: undefined }, children: stretched };
  const unstretched = yield* unstretchAtPageEnd(sheet, growing, { height, fullPageHeight });
  const room = { height, fullPageHeight, inside: 'page', remainder: 'drop' } as const;
  const uncutSplit = splitChildren(unstretched, {
    ...room,
    parent: growing,
    firstContent: 'mayMove',
  });
  if (!hasNextPage(uncutSplit)) {
    return { page: uncut, split: uncutSplit, next: undefined, least };
  }
  const parent = withPlacesKept({ ...growing, children: unstretched }, growing.style);
  const nodes = parent.children;
  const page = { ...uncut, style: { ...parent.style, height: uncut.style.height } };
  for (const firstContent of ['mayMove', 'splitsApart', 'mustStay'] as const) {
    const split = splitChildren(nodes, { ...room, parent, firstContent });
    if (!hasNextPage(split)) {
      return { page, split, next: undefined, least };
    }
    const nextPage = {
      ...page,
      children: split.next.map((node) => withBasisKept(node, parent)),
    };
    const work = remainingWork(split.next);
    const hasLessWork = work < Math.min(remainingWork(nodes), least.work);
    const next = yield* hasLessWork && layingOut === 'inParts'
      ? layOutLeading(sheet, nextPage, height)
      : layOutWhole(sheet, nextPage);
    if (hasLessWork) {
      return { page, split, next, least: { work, height: Infinity } };
    }
    const whole = yield* rest === undefined
      ? Effect.succeed({ page, rest })
      : layOutWhole(sheet, { ...page, children: nodes });
    const { height: heightLeft } = next.page.box;
    if (heightLeft < Math.min(whole.page.box.height, least.height) - rounding) {
      return { page, split, next, least: { ...least, height: heightLeft } };
    }
  }
  const split = placeFirstWhole(nodes);
  if (!hasNextPage(split)) {
    return { page, split, next: undefined, least };
  }
  const next = yield* layOutWhole(sheet, { ...page, children: split.next });

  return { page, split, next, least: { work: Infinity, height: Infinity } };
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
  const whole = yield* layOutPage(sheet, root, undefined);
  let layingOut: LayingOut = canLayOutInParts(whole) ? 'inParts' : 'whole';
  let remaining: Remaining | undefined = { page: whole, rest: undefined };
  let least: LeastLeft = { work: Infinity, height: Infinity };
  while (remaining !== undefined) {
    const pageNumber = firstPageNumber + pages.length;
    const context = { resolver, sheet, page: { _tag: 'Splitting', pageNumber } } as const;
    let unsplit: Remaining = remaining;
    let resolved = yield* resolveDynamicPage(context, unsplit.page);
    if (unsplit.rest !== undefined && !keepsDynamicHeights(unsplit.page, resolved)) {
      layingOut = 'whole';
      unsplit = yield* layOutWhole(sheet, withRest(unsplit.page, unsplit.rest));
      resolved = yield* resolveDynamicPage(context, unsplit.page);
    }
    const progress = yield* splitWithProgress({
      sheet,
      remaining: { page: resolved, rest: unsplit.rest },
      nodes: withRest(resolved, unsplit.rest).children,
      height,
      layingOut,
      least,
    });
    const { page, split, next } = progress;
    least = progress.least;
    for (const { _tag } of split.oversized) {
      yield* Effect.logWarning(
        `Node of type ${_tag.toLowerCase()} can't wrap between pages and it's bigger than available page height`,
      );
    }
    const current = yield* layOutPage(
      sheet,
      restyleView({ ...page, children: split.current }, 'belowFloats'),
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
