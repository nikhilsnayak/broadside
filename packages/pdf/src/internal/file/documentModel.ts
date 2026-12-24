// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - pdfkit: lib/document.js, lib/outline.js, lib/page.js

import type { PageLayout, PageMode } from '../../Pdf.ts';
import type { FontProgram } from '../font/font.ts';
import type { Dictionary, IndirectObject, PdfRef } from './pdfSyntax.ts';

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
  readonly userUnit: number;
  readonly content: ReadonlyArray<string>;
  readonly objects: ReadonlyArray<PageObject>;
  readonly destinations: ReadonlyArray<Destination>;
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
  readonly outline: ReadonlyArray<OutlineItem>;
}
