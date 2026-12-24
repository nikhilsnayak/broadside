// Ported from pdfkit's `PDFDocument`, `PDFReference`, `PDFPage`, `PDFOutline` and
// `StandardFont` and its file ID (lib/document.js, lib/reference.js, lib/page.js,
// lib/outline.js, lib/font.js, lib/font/standard.js, lib/security.js),
// MIT License, Copyright (c) 2014 Devon Govett.

import type { OutlineItem } from './documentModel.ts';
import { PdfRef, type IndirectObject, PdfString } from './pdfSyntax.ts';

interface Allocated {
  readonly ref: PdfRef;
  readonly item: OutlineItem;
  readonly children: ReadonlyArray<Allocated>;
}

export function outlineObjects(
  ref: () => PdfRef,
  outline: PdfRef,
  kids: ReadonlyArray<PdfRef>,
  items: ReadonlyArray<OutlineItem>,
) {
  const allocate = (item: OutlineItem): Allocated => ({
    ref: ref(),
    item,
    children: item.children.map(allocate),
  });
  const allocated = items.map(allocate);
  const written: Array<IndirectObject> = [];
  const links = (children: ReadonlyArray<Allocated>, expanded: boolean) =>
    children.length === 0
      ? {}
      : {
          Count: expanded ? children.length : undefined,
          First: children[0]?.ref,
          Last: children.at(-1)?.ref,
        };
  const end = (
    each: Allocated,
    parent: PdfRef,
    prev: PdfRef | undefined,
    next: PdfRef | undefined,
  ) => {
    const { item } = each;
    const page = kids[item.page];
    if (page === undefined) {
      throw new Error(`An outline item goes to page ${item.page}, which doesn't exist`);
    }
    each.children.forEach((child, i) => {
      end(child, each.ref, each.children[i - 1]?.ref, each.children[i + 1]?.ref);
    });
    written.push({
      ref: each.ref,
      value: {
        Dest:
          item.destination._tag === 'Fit'
            ? [page, 'Fit']
            : [
                page ?? null,
                'XYZ',
                item.destination.left,
                item.destination.top,
                item.destination.zoom,
              ],
        Parent: parent,
        Title: new PdfString(item.title),
        Prev: prev,
        Next: next,
        ...links(each.children, item.expanded),
      },
    });
  };
  allocated.forEach((each, i) => {
    end(each, outline, allocated[i - 1]?.ref, allocated[i + 1]?.ref);
  });
  return { written, root: links(allocated, false) };
}
