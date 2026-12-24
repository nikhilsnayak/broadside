// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/steps/resolveBookmarks.ts,
//   packages/render/src/operations/addBookmarks.ts

import type { OutlineItem } from '../file/documentModel.ts';
import type { Box } from '../layout/box.ts';
import type { Laid, LaidPage } from '../layout/laid.ts';
import type { OutlineEntry } from '../tree/nodes.ts';

interface Bookmarked {
  readonly entry: OutlineEntry;
  readonly box: Box;
}

function* bookmarksIn(laid: Laid): Generator<Bookmarked> {
  const { box, meta } = laid;
  if (meta.bookmark !== undefined) {
    yield { entry: meta.bookmark, box };
  }
  if (laid._tag === 'Text') {
    for (const entry of laid.bookmarks) {
      yield { entry, box };
    }
  }
  if (laid._tag === 'View') {
    for (const child of laid.children) {
      yield* bookmarksIn(child);
    }
  }
}

function destinationOf(
  { entry: { target }, box }: Bookmarked,
  page: LaidPage,
): OutlineItem['destination'] {
  if (target._tag === 'Fit') {
    return target;
  }
  return {
    _tag: 'Point',
    left: target.left ?? box.left,
    top: page.box.height - (target.top ?? box.top),
    zoom: target.zoom,
  };
}

export function outlineOf(pages: ReadonlyArray<LaidPage>): ReadonlyArray<OutlineItem> {
  const roots: Array<OutlineItem> = [];
  const childrenOf = new Map<OutlineEntry, Array<OutlineItem>>();
  for (const [pageIndex, page] of pages.entries()) {
    for (const bookmarked of bookmarksIn(page)) {
      const { title, expanded, parent } = bookmarked.entry;
      if (childrenOf.has(bookmarked.entry)) {
        continue;
      }
      const siblings = parent === undefined ? roots : (childrenOf.get(parent) ?? roots);
      const children: Array<OutlineItem> = [];
      siblings.push({
        title,
        expanded,
        page: pageIndex,
        destination: destinationOf(bookmarked, page),
        children,
      });
      childrenOf.set(bookmarked.entry, children);
    }
  }
  return roots;
}
