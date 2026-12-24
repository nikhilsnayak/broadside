// Ported from pdfkit's `PDFDocument`, `PDFReference`, `PDFPage`, `PDFOutline` and
// `StandardFont` and its file ID (lib/document.js, lib/reference.js, lib/page.js,
// lib/outline.js, lib/font.js, lib/font/standard.js, lib/security.js),
// MIT License, Copyright (c) 2014 Devon Govett.

import type { PageLayout, PageMode } from '../../Pdf.ts';
import type { FontProgram } from '../font/font.ts';
import { type Dictionary, PdfRef, type IndirectObject } from './pdfSyntax.ts';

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
  | {
      readonly category: 'Font';
      readonly name: string;
      readonly order: number;
      readonly program: FontProgram;
    };

export interface Annotation {
  readonly category: 'Annotation';
  readonly rect: readonly [number, number, number, number];
  readonly action:
    | { readonly S: 'URI'; readonly URI: string }
    | { readonly S: 'GoTo'; readonly D: string };
}

export type WriteImage = (ref: () => PdfRef) => {
  readonly ref: PdfRef;
  readonly objects: ReadonlyArray<IndirectObject>;
};

declare const imageName: unique symbol;

export type ImageName = string & { readonly [imageName]: true };

export interface EmbedImage {
  readonly category: 'EmbedImage';
  readonly name: ImageName;
  readonly write: WriteImage;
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
