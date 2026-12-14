// Ported from pdfkit's `PDFDocument`, `PDFReference`, `PDFPage`, `PDFOutline` and
// `StandardFont` and its file ID (lib/document.js, lib/reference.js, lib/page.js,
// lib/outline.js, lib/font.js, lib/font/standard.js, lib/security.js),
// MIT License, Copyright (c) 2014 Devon Govett.

import * as Digest from 'effect/crypto/Digest';
import * as Effect from 'effect/Effect';

import type { PageLayout, PageMode } from '../Pdf.ts';
import { convert, latin1, NameTree, number, PdfRef, PdfString } from './object.ts';
import type { Dictionary, Value } from './object.ts';
import { deflate } from './zlib.ts';

export interface Info {
  readonly Producer: string;
  readonly Creator: string;
  readonly CreationDate: Date;
  readonly Title?: string | undefined;
  readonly Author?: string | undefined;
  readonly Subject?: string | undefined;
  readonly Keywords?: string | undefined;
  readonly ModificationDate?: Date | undefined;
}

export type Resource =
  | { readonly category: 'ExtGState'; readonly name: string; readonly value: Dictionary }
  | { readonly category: 'Font'; readonly baseFont: string; readonly order: number };

export interface Annotation {
  readonly category: 'Annotation';
  readonly rect: readonly [number, number, number, number];
  readonly action:
    | { readonly S: 'URI'; readonly URI: string }
    | { readonly S: 'GoTo'; readonly D: string };
}

export interface ImageObjects {
  readonly objects: (ref: () => PdfRef) => {
    readonly ref: PdfRef;
    readonly objects: ReadonlyArray<IndirectObject>;
  };
}

declare const imageName: unique symbol;

export type ImageName = string & { readonly [imageName]: true };

export interface EmbedImage {
  readonly category: 'EmbedImage';
  readonly name: ImageName;
  readonly objects: ImageObjects;
}

export interface UseImage {
  readonly category: 'UseImage';
  readonly name: ImageName;
}

export type PageObject = Resource | Annotation | EmbedImage | UseImage;

export interface Destination {
  readonly name: string;
  readonly left: number;
  readonly top: number;
}

const named = (resource: Resource) =>
  resource.category === 'Font'
    ? {
        name: `F${resource.order}`,
        value: {
          Type: 'Font',
          BaseFont: resource.baseFont,
          Subtype: 'Type1',
          Encoding: 'WinAnsiEncoding',
        },
      }
    : resource;

export interface Page {
  readonly size: readonly [width: number, height: number];
  readonly userUnit?: number | undefined;
  readonly content: ReadonlyArray<string>;
  readonly objects?: ReadonlyArray<PageObject> | undefined;
  readonly destinations?: ReadonlyArray<Destination> | undefined;
}

export interface OutlineItem {
  readonly title: string;
  readonly expanded: boolean;
  readonly page: number;
  readonly destination:
    | { readonly _tag: 'Fit' }
    | {
        readonly _tag: 'Point';
        readonly left: number;
        readonly top: number;
        readonly zoom: number;
      };
  readonly children: ReadonlyArray<OutlineItem>;
}

export interface Document {
  readonly info: Info;
  readonly lang?: string | undefined;
  readonly pageLayout?: PageLayout | undefined;
  readonly pageMode?: PageMode | undefined;
  readonly pages: ReadonlyArray<Page>;
  readonly outline?: ReadonlyArray<OutlineItem> | undefined;
}

export interface Options {
  readonly compress: boolean;
}

export type IndirectObject =
  | { readonly ref: PdfRef; readonly value: Value; readonly stream?: undefined }
  | { readonly ref: PdfRef; readonly value: Dictionary; readonly stream: Uint8Array<ArrayBuffer> };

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

const upperFirst = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

const lines = (text: ReadonlyArray<string>) => text.map((line) => `${line}\n`).join('');

const concat = (chunks: ReadonlyArray<Uint8Array>) => {
  const out = new Uint8Array(chunks.reduce((length, chunk) => length + chunk.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
};

const fileId = (
  md5: (data: Uint8Array) => Uint8Array,
  info: Info,
  entries: ReadonlyArray<readonly [string, string | Date]>,
) =>
  md5(
    new TextEncoder().encode(
      lines([
        String(info.CreationDate.getTime()),
        ...entries.map(([key, value]) => `${key}: ${value.valueOf()}`),
      ]),
    ),
  );

interface Allocated {
  readonly ref: PdfRef;
  readonly item: OutlineItem;
  readonly children: ReadonlyArray<Allocated>;
}

const outlineObjects = (
  ref: () => PdfRef,
  outline: PdfRef,
  kids: ReadonlyArray<PdfRef>,
  items: ReadonlyArray<OutlineItem>,
) => {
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
    each.children.forEach((child, i) =>
      end(child, each.ref, each.children[i - 1]?.ref, each.children[i + 1]?.ref),
    );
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
  allocated.forEach((each, i) => end(each, outline, allocated[i - 1]?.ref, allocated[i + 1]?.ref));
  return { written, root: links(allocated, false) };
};

const objects = (document: Document) => {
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
  const fonts: Array<{ readonly object: IndirectObject; readonly order: number }> = [];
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
    const flip = `${[1, 0, 0, -1, 0, height].map(number).join(' ')} cm`;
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
        const embedded = object.objects.objects(ref);
        shared.set(`XObject/${object.name}`, embedded.ref);
        written.push(...embedded.objects);
        continue;
      }
      if (object.category === 'UseImage') {
        const target = shared.get(`XObject/${object.name}`);
        if (target === undefined) {
          throw new Error(`The image ${object.name} is used before it is embedded`);
        }
        (categories['XObject'] ??= {})[object.name] = target;
        continue;
      }
      const { category } = object;
      const { name, value } = named(object);
      const key = `${category}/${name}`;
      let target = shared.get(key);
      if (target === undefined) {
        target = ref();
        shared.set(key, target);
        if (object.category === 'Font') {
          fonts.push({ object: { ref: target, value }, order: object.order });
        } else {
          written.push({ ref: target, value });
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
    ...fonts.toSorted((a, b) => a.order - b.order).map(({ object }) => object),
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
};

const finish = (object: IndirectObject, compress: boolean): Effect.Effect<IndirectObject> => {
  if (object.stream === undefined) {
    return Effect.succeed(object);
  }
  const { ref, value, stream } = object;
  const deflated = compress && value['Filter'] === undefined;
  return (deflated ? deflate(stream) : Effect.succeed(stream)).pipe(
    Effect.map((bytes) => ({
      ref,
      value: { ...value, Length: bytes.length, Filter: deflated ? 'FlateDecode' : value['Filter'] },
      stream: bytes,
    })),
  );
};

const serialize = (written: ReadonlyArray<IndirectObject>, trailer: Dictionary) => {
  const out: Array<Uint8Array> = [];
  let offset = 0;
  const push = (chunk: Uint8Array) => {
    out.push(chunk);
    offset += chunk.length;
  };
  const line = (text: string) => push(latin1(`${text}\n`));
  const offsets: Array<number | undefined> = Array.from({ length: written.length + 1 });

  line('%PDF-1.3');
  line('%\xFF\xFF\xFF\xFF');
  for (const { ref, value, stream } of written) {
    offsets[ref.id] = offset;
    line(`${ref.id} 0 obj`);
    line(convert(value));
    if (stream !== undefined) {
      line('stream');
      push(stream);
      line('');
      line('endstream');
    }
    line('endobj');
  }

  const xref = offset;
  line('xref');
  line(`0 ${written.length + 1}`);
  line('0000000000 65535 f ');
  for (let id = 1; id <= written.length; id++) {
    const at = offsets[id];
    if (at === undefined) {
      throw new Error(`object ${id} was never written`);
    }
    line(`${String(at).padStart(10, '0')} 00000 n `);
  }
  line('trailer');
  line(convert(trailer));
  line('startxref');
  line(String(xref));
  line('%%EOF');
  return concat(out);
};

export const write = Effect.fnUntraced(function* (document: Document, options: Options) {
  const md5 = Digest.md5.implementation;
  if (md5 === undefined) {
    return yield* Effect.die(new Error('effect/crypto has no MD5 implementation'));
  }
  const { written, root, info, entries } = objects(document);
  const id = fileId(md5, document.info, entries);
  const finished = yield* Effect.forEach(written, (object) => finish(object, options.compress));
  return serialize(finished, { Size: finished.length + 1, Root: root, Info: info, ID: [id, id] });
});
