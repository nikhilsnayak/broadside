// Link substitution and link styles ported from react-pdf's layout
// (packages/layout/src/steps/resolveLinkSubstitution, steps/resolveStyles), MIT License,
// Copyright (c) 2017-present Diego Muracciole.

import type {
  HitSlop,
  ImageProps,
  PageNumbers,
  TextProps,
  Style,
  PageProps,
  DocumentProps,
} from '../../Pdf.ts';
import type { LoadedImage } from '../image/loadedImage.ts';

export interface Link {
  readonly target: string | undefined;
  readonly hitSlop: HitSlop | undefined;
}

export type ImageSrc = ImageProps['src'];

export interface NodeMeta {
  readonly debug: boolean;
  readonly id: string | undefined;
  readonly link: Link | undefined;
  readonly bookmark: OutlineEntry | undefined;
}

export interface OutlineEntry {
  readonly title: string;
  readonly expanded: boolean;
  readonly target:
    | { readonly _tag: 'Fit' }
    | {
        readonly _tag: 'Point';
        readonly top: number | undefined;
        readonly left: number | undefined;
        readonly zoom: number;
      };
  readonly parent: OutlineEntry | undefined;
}

export type Placement =
  | { readonly _tag: 'Fixed' }
  | {
      readonly _tag: 'Flowing';
      readonly break: boolean;
      readonly wrap: boolean;
      readonly minPresenceAhead: number;
    };

export interface Dynamic {
  readonly render: (page: PageNumbers) => unknown;
  readonly parent: OutlineEntry | undefined;
}

export type Content<A> =
  | { readonly _tag: 'Children'; readonly children: ReadonlyArray<A> }
  | { readonly _tag: 'Render'; readonly dynamic: Dynamic };

export type Hyphenation = Pick<TextProps, 'hyphenationCallback' | 'hyphenationPenalty'>;

export interface LineBreaks {
  readonly orphans: number;
  readonly widows: number;
}

export type Node<I = LoadedImage> = ViewNode<I> | TextNode<I> | ImageNode<I>;

export interface ViewNode<I = LoadedImage> {
  readonly _tag: 'View';
  readonly style: Style | undefined;
  readonly meta: NodeMeta;
  readonly placement: Placement;
  readonly background: I | undefined;
  readonly content: Content<Node<I>>;
}

export interface ImageNode<I = LoadedImage> {
  readonly _tag: 'Image';
  readonly style: Style | undefined;
  readonly meta: NodeMeta;
  readonly placement: Placement;
  readonly image: I;
}

export interface TextNode<I = LoadedImage> {
  readonly _tag: 'Text';
  readonly style: Style | undefined;
  readonly hyphenation: Hyphenation;
  readonly meta: NodeMeta;
  readonly placement: Placement;
  readonly lineBreaks: LineBreaks;
  readonly content: Content<Phrase<I>>;
}

export type Phrase<I = LoadedImage> = string | Span<I> | InlineImage<I>;

export interface Span<I = LoadedImage> {
  readonly _tag: 'Span';
  readonly style: Style | undefined;
  readonly link: Link | undefined;
  readonly bookmark: OutlineEntry | undefined;
  readonly children: ReadonlyArray<Phrase<I>>;
}

export interface InlineImage<I = LoadedImage> {
  readonly _tag: 'Image';
  readonly style: Style | undefined;
  readonly bookmark: OutlineEntry | undefined;
  readonly image: I;
}

export interface Page<I = LoadedImage> {
  readonly props: Omit<PageProps, 'id' | 'debug' | 'bookmark'>;
  readonly style: Style | undefined;
  readonly meta: NodeMeta;
  readonly children: ReadonlyArray<Node<I>>;
}

export interface Tree<I = LoadedImage> {
  readonly props: DocumentProps;
  readonly pages: ReadonlyArray<Page<I>>;
}
