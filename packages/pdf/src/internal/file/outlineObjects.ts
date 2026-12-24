// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - pdfkit: lib/outline.js

import type { OutlineItem } from './documentModel.ts';
import { type IndirectObject, type PdfRef, PdfString } from './pdfSyntax.ts';

interface NumberedItem {
  readonly ref: PdfRef;
  readonly item: OutlineItem;
  readonly children: ReadonlyArray<NumberedItem>;
}

interface OutlineTargets {
  readonly root: PdfRef;
  readonly pages: ReadonlyArray<PdfRef>;
}

function numberItem(newRef: () => PdfRef, item: OutlineItem): NumberedItem {
  return {
    ref: newRef(),
    item,
    children: item.children.map((child) => numberItem(newRef, child)),
  };
}

function childLinks(children: ReadonlyArray<NumberedItem>, expanded: boolean) {
  return children.length === 0
    ? {}
    : {
        Count: expanded ? children.length : undefined,
        First: children[0]?.ref,
        Last: children.at(-1)?.ref,
      };
}

function destinationOf(page: PdfRef, destination: OutlineItem['destination']) {
  return destination._tag === 'Fit'
    ? [page, 'Fit']
    : [page, 'XYZ', destination.left, destination.top, destination.zoom];
}

function siblingObjects(
  siblings: ReadonlyArray<NumberedItem>,
  parent: PdfRef,
  pages: ReadonlyArray<PdfRef>,
): ReadonlyArray<IndirectObject> {
  return siblings.flatMap(({ ref, item, children }, index): ReadonlyArray<IndirectObject> => {
    const page = pages[item.page];
    if (page === undefined) {
      throw new Error(`An outline item goes to page ${item.page}, which doesn't exist`);
    }
    return [
      ...siblingObjects(children, ref, pages),
      {
        ref,
        value: {
          Dest: destinationOf(page, item.destination),
          Parent: parent,
          Title: new PdfString(item.title),
          Prev: siblings[index - 1]?.ref,
          Next: siblings[index + 1]?.ref,
          ...childLinks(children, item.expanded),
        },
      },
    ];
  });
}

export function outlineObjects(
  newRef: () => PdfRef,
  { root, pages }: OutlineTargets,
  items: ReadonlyArray<OutlineItem>,
): ReadonlyArray<IndirectObject> {
  const numbered = items.map((item) => numberItem(newRef, item));
  return [
    ...siblingObjects(numbered, root, pages),
    { ref: root, value: childLinks(numbered, false) },
  ];
}
