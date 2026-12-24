// Ported from pdfkit's `PDFDocument`, `PDFReference`, `PDFPage`, `PDFOutline` and
// `StandardFont` and its file ID (lib/document.js, lib/reference.js, lib/page.js,
// lib/outline.js, lib/font.js, lib/font/standard.js, lib/security.js),
// MIT License, Copyright (c) 2014 Devon Govett.

import type { FontProgram } from '../font/font.ts';
import type { Info, Document } from './documentModel.ts';
import { outlineObjects } from './outlineObjects.ts';
import {
  PdfRef,
  type IndirectObject,
  type Value,
  formatNumber,
  PdfString,
  latin1,
  NameTree,
} from './pdfSyntax.ts';

const infoKeys = [
  'Producer',
  'Creator',
  'CreationDate',
  'Title',
  'Author',
  'Subject',
  'Keywords',
  'ModificationDate',
] as const satisfies ReadonlyArray<keyof Info>;

function upperFirst(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function lines(text: ReadonlyArray<string>) {
  return text.map((line) => `${line}\n`).join('');
}

export function fileId(
  md5: (data: Uint8Array) => Uint8Array,
  info: Info,
  entries: ReadonlyArray<readonly [string, string | Date]>,
) {
  return md5(
    new TextEncoder().encode(
      lines([
        String(info.CreationDate.getTime()),
        ...entries.map(([key, value]) => `${key}: ${value.valueOf()}`),
      ]),
    ),
  );
}

export function documentObjects(document: Document) {
  let lastId = 0;
  const ref = () => new PdfRef(++lastId);
  const pages = ref();
  const names = ref();
  const root = ref();
  const outline = ref();
  const viewerPreferences = ref();

  const written: Array<IndirectObject> = [];
  const kids: Array<PdfRef> = [];
  const destinations = new Map<string, Value>();
  const shared = new Map<string, PdfRef>();
  const fonts: Array<{
    readonly ref: PdfRef;
    readonly order: number;
    readonly program: FontProgram;
  }> = [];
  for (const {
    size: [width, height],
    userUnit = 1,
    content,
    objects: used = [],
    destinations: pageDestinations = [],
  } of document.pages) {
    const contents = ref();
    const resources = ref();
    const page = ref();
    const flip = `${[1, 0, 0, -1, 0, height].map(formatNumber).join(' ')} cm`;
    const categories: Record<string, Record<string, PdfRef>> = {};
    const annotations: Array<PdfRef> = [];
    for (const object of used) {
      if (object.category === 'Annotation') {
        const { action } = object;
        const actionRef = ref();
        const annotation = ref();
        written.push(
          {
            ref: actionRef,
            value:
              action.S === 'URI'
                ? { S: action.S, URI: new PdfString(action.URI) }
                : { S: action.S, D: new PdfString(action.D) },
          },
          {
            ref: annotation,
            value: {
              Subtype: 'Link',
              A: actionRef,
              Type: 'Annot',
              Rect: object.rect,
              Border: [0, 0, 0],
              F: 4,
            },
          },
        );
        annotations.push(annotation);
        continue;
      }
      if (object.category === 'EmbedImage') {
        const embedded = object.write(ref);
        shared.set(`XObject/${object.name}`, embedded.ref);
        written.push(...embedded.objects);
        continue;
      }
      if (object.category === 'UseImage') {
        const target = shared.get(`XObject/${object.name}`);
        if (target === undefined) {
          throw new Error(`The image ${object.name} is used before it is embedded`);
        }
        (categories.XObject ??= {})[object.name] = target;
        continue;
      }
      const { category, name } = object;
      const key = `${category}/${name}`;
      let target = shared.get(key);
      if (target === undefined) {
        target = ref();
        shared.set(key, target);
        if (object.category === 'Font') {
          fonts.push({ ref: target, order: object.order, program: object.program });
        } else {
          written.push({ ref: target, value: object.value });
        }
      }
      (categories[category] ??= {})[name] = target;
    }
    written.push(
      {
        ref: page,
        value: {
          Type: 'Page',
          Parent: pages,
          MediaBox: [0, 0, width, height],
          Contents: contents,
          Resources: resources,
          UserUnit: userUnit,
          Annots: annotations.length === 0 ? undefined : annotations,
        },
      },
      {
        ref: resources,
        value: {
          ProcSet: ['PDF', 'Text', 'ImageB', 'ImageC', 'ImageI'],
          ...categories,
          ColorSpace: {},
        },
      },
      { ref: contents, value: {}, stream: latin1(lines([flip, ...content])) },
    );
    kids.push(page);
    for (const { name, left, top } of pageDestinations) {
      destinations.set(name, [page, 'XYZ', left, top, null]);
    }
  }

  const outlineItems = outlineObjects(ref, outline, kids, document.outline ?? []);

  const entries = infoKeys.flatMap((key): Array<readonly [string, string | Date]> => {
    const value = document.info[key];
    return value === undefined ? [] : [[key, value]];
  });
  const info = ref();
  const infoDictionary: Record<string, Value> = {};
  for (const [key, value] of entries) {
    const entry = ref();
    written.push({ ref: entry, value: typeof value === 'string' ? new PdfString(value) : value });
    infoDictionary[key] = entry;
  }

  written.push(
    { ref: info, value: infoDictionary },
    ...fonts
      .toSorted((a, b) => a.order - b.order)
      .flatMap((font) => font.program.objects(ref, font.ref)),
    ...outlineItems.written,
    { ref: outline, value: outlineItems.root },
    {
      ref: root,
      value: {
        Type: 'Catalog',
        Pages: pages,
        Names: names,
        Lang: document.lang === undefined ? undefined : new PdfString(document.lang),
        PageLayout: document.pageLayout === undefined ? undefined : upperFirst(document.pageLayout),
        ViewerPreferences: viewerPreferences,
        ...(document.pageMode === undefined ? {} : { PageMode: upperFirst(document.pageMode) }),
        ...(outlineItems.written.length === 0 ? {} : { Outlines: outline }),
        ...(outlineItems.written.length === 0 || document.pageMode !== undefined
          ? {}
          : { PageMode: 'UseOutlines' }),
      },
    },
    { ref: pages, value: { Type: 'Pages', Count: kids.length, Kids: kids } },
    {
      ref: names,
      value: {
        Dests: new NameTree([...destinations]),
      },
    },
    { ref: viewerPreferences, value: { DisplayDocTitle: true } },
  );

  return { written, root, info, entries };
}
