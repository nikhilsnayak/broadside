// Ported from react-pdf's bookmarks (packages/layout/src/steps/resolveBookmarks and
// packages/render/src/operations/addBookmarks), MIT License, Copyright (c) 2017-present
// Diego Muracciole.

import type { OutlineItem } from '../file/documentModel.ts';
import type { LaidPage, Laid } from '../layout/laid.ts';
import type { OutlineEntry } from '../tree/nodes.ts';

export function outlineOf(pages: ReadonlyArray<LaidPage>): ReadonlyArray<OutlineItem> {
  const roots: Array<OutlineItem> = [];
  const added = new Map<OutlineEntry, Array<OutlineItem>>();
  const add = (entry: OutlineEntry, laid: Laid, page: number, height: number) => {
    if (added.has(entry)) {
      return;
    }
    const { target } = entry;
    const children: Array<OutlineItem> = [];
    const siblings = entry.parent === undefined ? undefined : added.get(entry.parent);
    (siblings ?? roots).push({
      title: entry.title,
      expanded: entry.expanded,
      page,
      destination:
        target._tag === 'Fit'
          ? target
          : {
              _tag: 'Point',
              left: target.left ?? laid.box.left,
              top: height - (target.top ?? laid.box.top),
              zoom: target.zoom,
            },
      children,
    });
    added.set(entry, children);
  };
  const walk = (laid: Laid, page: number, height: number) => {
    if (laid.meta.bookmark !== undefined) {
      add(laid.meta.bookmark, laid, page, height);
    }
    if (laid._tag === 'Text') {
      for (const entry of laid.bookmarks) {
        add(entry, laid, page, height);
      }
    }
    if (laid._tag === 'View') {
      for (const child of laid.children) {
        walk(child, page, height);
      }
    }
  };
  pages.forEach((page, index) => {
    walk(page, index, page.box.height);
  });
  return roots;
}
