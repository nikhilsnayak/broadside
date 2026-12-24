// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - pdfkit: lib/document.js, lib/mixins/outline.js

import { infoObjects } from './documentInfo.ts';
import type { Document } from './documentModel.ts';
import { outlineObjects } from './outlineObjects.ts';
import { pageTreeObjects } from './pageObjects.ts';
import { type Dictionary, type IndirectObject, NameTree, PdfRef, PdfString } from './pdfSyntax.ts';

function upperFirst(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function openingView({ outline, pageMode }: Document, outlineRef: PdfRef): Dictionary {
  const outlines = outline.length === 0 ? undefined : outlineRef;
  return pageMode === undefined
    ? { Outlines: outlines, PageMode: outlines && 'UseOutlines' }
    : { PageMode: upperFirst(pageMode), Outlines: outlines };
}

export function documentObjects(document: Document) {
  let lastId = 0;
  const newRef = () => new PdfRef(++lastId);
  const pageTree = newRef();
  const names = newRef();
  const catalog = newRef();
  const outlineRoot = newRef();
  const viewerPreferences = newRef();

  const pages = pageTreeObjects(newRef, pageTree, document.pages);
  const outline = outlineObjects(
    newRef,
    { root: outlineRoot, pages: pages.pageRefs },
    document.outline,
  );
  const info = infoObjects(newRef, document.info);
  const fonts = pages.fonts
    .toSorted((a, b) => a.order - b.order)
    .flatMap(({ ref, program }) => program.objects(newRef, ref));

  const objects: ReadonlyArray<IndirectObject> = [
    ...pages.objects,
    ...info.objects,
    ...fonts,
    ...outline,
    {
      ref: catalog,
      value: {
        Type: 'Catalog',
        Pages: pageTree,
        Names: names,
        Lang: document.lang === undefined ? undefined : new PdfString(document.lang),
        PageLayout: document.pageLayout === undefined ? undefined : upperFirst(document.pageLayout),
        ViewerPreferences: viewerPreferences,
        ...openingView(document, outlineRoot),
      },
    },
    {
      ref: pageTree,
      value: { Type: 'Pages', Count: pages.pageRefs.length, Kids: pages.pageRefs },
    },
    { ref: names, value: { Dests: new NameTree(pages.destinations) } },
    { ref: viewerPreferences, value: { DisplayDocTitle: true } },
  ];
  return { objects, catalog, info: info.ref };
}
