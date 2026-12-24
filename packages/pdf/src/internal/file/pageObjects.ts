// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - pdfkit: lib/document.js, lib/font.js, lib/mixins/annotations.js, lib/page.js

import type { FontProgram } from '../font/font.ts';
import type { Annotation, ImageName, Page } from './documentModel.ts';
import {
  formatNumbers,
  type IndirectObject,
  latin1,
  type PdfRef,
  PdfString,
  type Value,
} from './pdfSyntax.ts';

interface UsedFont {
  readonly ref: PdfRef;
  readonly order: number;
  readonly program: FontProgram;
}

interface SharedRefs {
  readonly images: Map<ImageName, PdfRef>;
  readonly graphicsStates: Map<string, PdfRef>;
  readonly fonts: Map<string, UsedFont>;
}

function annotationObjects(newRef: () => PdfRef, { rect, action }: Annotation) {
  const actionRef = newRef();
  const ref = newRef();
  const objects: ReadonlyArray<IndirectObject> = [
    {
      ref: actionRef,
      value:
        action.S === 'URI'
          ? { S: action.S, URI: new PdfString(action.URI) }
          : { S: action.S, D: new PdfString(action.D) },
    },
    {
      ref,
      value: {
        Subtype: 'Link',
        A: actionRef,
        Type: 'Annot',
        Rect: rect,
        Border: [0, 0, 0],
        F: 4,
      },
    },
  ];
  return { ref, objects };
}

function usedObjects(newRef: () => PdfRef, shared: SharedRefs, page: Page) {
  const objects: Array<IndirectObject> = [];
  const annotations: Array<PdfRef> = [];
  const resources: Record<string, Record<string, PdfRef>> = {};
  const addResource = (category: string, name: string, ref: PdfRef) => {
    (resources[category] ??= {})[name] = ref;
  };

  for (const object of page.objects) {
    switch (object.category) {
      case 'Annotation': {
        const annotation = annotationObjects(newRef, object);
        objects.push(...annotation.objects);
        annotations.push(annotation.ref);
        break;
      }
      case 'EmbedImage': {
        const image = object.write(newRef);
        objects.push(...image.objects);
        shared.images.set(object.name, image.ref);
        break;
      }
      case 'UseImage': {
        const ref = shared.images.get(object.name);
        if (ref === undefined) {
          throw new Error(`The image ${object.name} is used before it is embedded`);
        }
        addResource('XObject', object.name, ref);
        break;
      }
      case 'ExtGState': {
        let ref = shared.graphicsStates.get(object.name);
        if (ref === undefined) {
          ref = newRef();
          objects.push({ ref, value: object.value });
          shared.graphicsStates.set(object.name, ref);
        }
        addResource('ExtGState', object.name, ref);
        break;
      }
      case 'Font': {
        const { name, order, program } = object;
        const font = shared.fonts.get(name) ?? { ref: newRef(), order, program };
        shared.fonts.set(name, font);
        addResource('Font', name, font.ref);
        break;
      }
    }
  }
  return { objects, annotations, resources };
}

export function pageTreeObjects(newRef: () => PdfRef, treeRef: PdfRef, pages: ReadonlyArray<Page>) {
  const shared: SharedRefs = { images: new Map(), graphicsStates: new Map(), fonts: new Map() };
  const objects: Array<IndirectObject> = [];
  const pageRefs: Array<PdfRef> = [];
  const destinations = new Map<string, Value>();

  for (const page of pages) {
    const [width, height] = page.size;
    const contentRef = newRef();
    const resourcesRef = newRef();
    const pageRef = newRef();
    const used = usedObjects(newRef, shared, page);
    const operators = [`${formatNumbers(1, 0, 0, -1, 0, height)} cm`, ...page.content];

    objects.push(
      ...used.objects,
      {
        ref: pageRef,
        value: {
          Type: 'Page',
          Parent: treeRef,
          MediaBox: [0, 0, width, height],
          Contents: contentRef,
          Resources: resourcesRef,
          UserUnit: page.userUnit,
          Annots: used.annotations.length === 0 ? undefined : used.annotations,
        },
      },
      {
        ref: resourcesRef,
        value: {
          ProcSet: ['PDF', 'Text', 'ImageB', 'ImageC', 'ImageI'],
          ...used.resources,
          ColorSpace: {},
        },
      },
      {
        ref: contentRef,
        value: {},
        stream: latin1(operators.map((operator) => `${operator}\n`).join('')),
      },
    );
    pageRefs.push(pageRef);
    for (const { name, left, top } of page.destinations) {
      destinations.set(name, [pageRef, 'XYZ', left, top, null]);
    }
  }

  return { objects, pageRefs, destinations, fonts: [...shared.fonts.values()] };
}
