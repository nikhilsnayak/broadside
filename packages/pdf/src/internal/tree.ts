// Link substitution and link styles ported from react-pdf's layout
// (packages/layout/src/steps/resolveLinkSubstitution, steps/resolveStyles), MIT License,
// Copyright (c) 2017-present Diego Muracciole.

import type { Renderer } from 'effect/ui';

import type {
  Bookmark,
  DocumentProps,
  HitSlop,
  ImageBackgroundProps,
  ImageProps,
  LinkProps,
  PageNumbers,
  PageProps,
  PlacementProps,
  Style,
  TextProps,
  ViewProps,
} from '../Pdf.ts';
import type { LoadedImage } from './images.ts';

export interface Link {
  readonly target: string | undefined;
  readonly hitSlop: HitSlop | undefined;
}

export type ImageSrc = ImageProps['src'];

export interface RenderProps {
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
  readonly render: RenderProps;
  readonly placement: Placement;
  readonly background: I | undefined;
  readonly content: Content<Node<I>>;
}

export interface ImageNode<I = LoadedImage> {
  readonly _tag: 'Image';
  readonly style: Style | undefined;
  readonly render: RenderProps;
  readonly placement: Placement;
  readonly image: I;
}

export interface TextNode<I = LoadedImage> {
  readonly _tag: 'Text';
  readonly style: Style | undefined;
  readonly hyphenation: Hyphenation;
  readonly render: RenderProps;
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
  readonly render: RenderProps;
  readonly children: ReadonlyArray<Node<I>>;
}

export interface Tree<I = LoadedImage> {
  readonly props: DocumentProps;
  readonly pages: ReadonlyArray<Page<I>>;
}

type Leaf = Exclude<Renderer.ServerNode, { readonly _tag: 'Range' }>;

type Element = Extract<Leaf, { readonly _tag: 'Element' }>;

const none: RenderProps = { debug: false, id: undefined, link: undefined, bookmark: undefined };

const linkStyle: Style = { color: 'blue', textDecoration: 'underline' };

function withArticle(noun: string) {
  return /^[aeiou]/i.test(noun) ? `An ${noun}` : `A ${noun}`;
}

function styleOf(node: Element) {
  return node.props['style'] as Style | undefined;
}

function bookmarkOf(node: Element, parent: OutlineEntry | undefined): OutlineEntry | undefined {
  const bookmark = node.props['bookmark'] as Bookmark | false | null | undefined;
  if (bookmark === undefined || bookmark === null || bookmark === false) {
    return undefined;
  }
  if (typeof bookmark !== 'object' || typeof bookmark.title !== 'string') {
    throw new Error('A bookmark needs a title');
  }
  if (bookmark.fit === true) {
    for (const key of ['top', 'left', 'zoom'] as const) {
      if (bookmark[key] !== undefined) {
        throw new Error(`A bookmark that fits the page can't set ${key}`);
      }
    }
  }
  return {
    title: bookmark.title,
    expanded: bookmark.expanded === true,
    target:
      bookmark.fit === true
        ? { _tag: 'Fit' }
        : { _tag: 'Point', top: bookmark.top, left: bookmark.left, zoom: bookmark.zoom ?? 0 },
    parent,
  };
}

function renderOf(node: Element, bookmark: OutlineEntry | undefined, link?: Link): RenderProps {
  return {
    debug: Boolean(node.props['debug']),
    id: node.props['id'] as string | undefined,
    link,
    bookmark,
  };
}

const flowing: Placement = { _tag: 'Flowing', break: false, wrap: true, minPresenceAhead: 0 };

function placementOf(node: Element, wraps = true): Placement {
  const props = node.props as PlacementProps;
  if (props.fixed === true) {
    for (const key of ['break', 'wrap', 'minPresenceAhead'] as const) {
      if (props[key] !== undefined) {
        throw new Error(`A fixed ${node.tag} can't set ${key}`);
      }
    }
    return { _tag: 'Fixed' };
  }
  return {
    _tag: 'Flowing',
    break: props.break === true,
    wrap: wraps && props.wrap !== false,
    minPresenceAhead: props.minPresenceAhead ?? 0,
  };
}

function contentOf<A>(
  node: Element,
  enclosing: OutlineEntry | undefined,
  of: (nodes: ReadonlyArray<Renderer.ServerNode>) => ReadonlyArray<A>,
): Content<A> {
  const { render } = node.props as ViewProps | TextProps;
  if (render === undefined) {
    return { _tag: 'Children', children: of(node.children) };
  }
  if (node.children.length > 0) {
    throw new Error(`${withArticle(node.tag)} with render holds no children`);
  }
  return { _tag: 'Render', dynamic: { render, parent: enclosing } };
}

export function inner(nodes: ReadonlyArray<Renderer.ServerNode>) {
  return flat(nodes).flatMap((node) => (node._tag === 'Element' ? node.children : []));
}

function flat(nodes: ReadonlyArray<Renderer.ServerNode>): ReadonlyArray<Leaf> {
  return nodes.flatMap((node) => (node._tag === 'Range' ? flat(node.children) : [node]));
}

function elements(nodes: ReadonlyArray<Leaf>, parent: string): ReadonlyArray<Element> {
  return nodes.map((node) => {
    if (node._tag === 'Text') {
      throw new Error(
        parent === 'link'
          ? 'A link holds strings only alongside text elements'
          : 'Text must be inside a text or link element',
      );
    }
    return node;
  });
}

function expect(tag: string, node: Element, parent: string) {
  if (node.tag !== tag) {
    throw new Error(`${withArticle(parent)} holds ${tag} elements, not ${node.tag}`);
  }
  return node;
}

export function content(
  nodes: ReadonlyArray<Renderer.ServerNode>,
  parent: string,
  enclosing: OutlineEntry | undefined,
): ReadonlyArray<Phrase<ImageSrc>> {
  return flat(nodes).map((node) => {
    if (node._tag === 'Text') {
      return node.text;
    }
    switch (node.tag) {
      case 'text':
        return span(node, enclosing);
      case 'link':
        return inlineLink(node, enclosing);
      case 'image':
        return inlineImage(node, enclosing);
      default:
        throw new Error(
          `${withArticle(parent)} holds strings, text, link and image elements, not ${node.tag}`,
        );
    }
  });
}

function propsOf<Props extends ImageProps | ImageBackgroundProps | LinkProps>(
  node: Element,
): Props {
  const props = node.props as Partial<Props>;
  if (props.src === undefined) {
    throw new Error(`${withArticle(node.tag)} needs a src`);
  }
  return props as Props;
}

function sourceOf(node: Element): ImageSrc {
  if (node.children.length > 0) {
    throw new Error('An image holds no children');
  }
  return propsOf<ImageProps>(node).src;
}

function inlineImage(node: Element, enclosing: OutlineEntry | undefined): InlineImage<ImageSrc> {
  return {
    _tag: 'Image',
    style: styleOf(node),
    bookmark: bookmarkOf(node, enclosing),
    image: sourceOf(node),
  };
}

function span(node: Element, enclosing: OutlineEntry | undefined): Span<ImageSrc> {
  if ((node.props as TextProps).render !== undefined) {
    throw new Error("A nested text can't have render");
  }
  const bookmark = bookmarkOf(node, enclosing);
  return {
    _tag: 'Span',
    style: styleOf(node),
    link: undefined,
    bookmark,
    children: content(node.children, 'text', bookmark ?? enclosing),
  };
}

function text(node: Element, enclosing: OutlineEntry | undefined): TextNode<ImageSrc> {
  const { hyphenationCallback, hyphenationPenalty, orphans, widows } = node.props as TextProps;
  const bookmark = bookmarkOf(node, enclosing);
  const inner = bookmark ?? enclosing;
  return {
    _tag: 'Text',
    style: styleOf(node),
    hyphenation: { hyphenationCallback, hyphenationPenalty },
    render: renderOf(node, bookmark),
    placement: placementOf(node),
    lineBreaks: { orphans: orphans || 2, widows: widows || 2 },
    content: contentOf(node, inner, (nodes) => content(nodes, 'text', inner)),
  };
}

function inlineLink(node: Element, enclosing: OutlineEntry | undefined): Span<ImageSrc> {
  const { src } = propsOf<LinkProps>(node);
  const bookmark = bookmarkOf(node, enclosing);
  return {
    _tag: 'Span',
    style: { ...linkStyle, ...styleOf(node) },
    link: { target: src || undefined, hitSlop: undefined },
    bookmark,
    children: content(node.children, 'link inside a text', bookmark ?? enclosing),
  };
}

function isText(node: Leaf) {
  return node._tag === 'Element' && node.tag === 'text';
}

function link(node: Element, enclosing: OutlineEntry | undefined): ViewNode<ImageSrc> {
  const { src, hitSlop } = propsOf<LinkProps>(node);
  const bookmark = bookmarkOf(node, enclosing);
  const inner = bookmark ?? enclosing;
  const nodes = flat(node.children);
  const wraps =
    nodes.every((each) => each._tag === 'Text') ||
    (!nodes.every(isText) && nodes.every((each) => each._tag === 'Text' || isText(each)));
  return {
    _tag: 'View',
    style: { ...linkStyle, ...styleOf(node) },
    render: renderOf(node, bookmark, { target: src || undefined, hitSlop }),
    placement: placementOf(node),
    background: undefined,
    content: {
      _tag: 'Children',
      children: wraps
        ? [
            {
              _tag: 'Text',
              style: undefined,
              hyphenation: {},
              render: none,
              placement: flowing,
              lineBreaks: { orphans: 2, widows: 2 },
              content: { _tag: 'Children', children: content(nodes, 'link', inner) },
            },
          ]
        : elements(nodes, 'link').map((each) => child(each, 'link', inner)),
    },
  };
}

export function child(
  node: Element,
  parent: string,
  enclosing: OutlineEntry | undefined,
): Node<ImageSrc> {
  switch (node.tag) {
    case 'text':
      return text(node, enclosing);
    case 'view':
      return view(node, enclosing, undefined);
    case 'imageBackground':
      return view(node, enclosing, propsOf<ImageBackgroundProps>(node).src);
    case 'link':
      return link(node, enclosing);
    case 'image':
      return image(node, enclosing);
    default:
      throw new Error(
        `${withArticle(parent)} holds view, text, link, image and imageBackground elements, not ${node.tag}`,
      );
  }
}

export function children(
  nodes: ReadonlyArray<Renderer.ServerNode>,
  parent: string,
  enclosing: OutlineEntry | undefined,
) {
  return elements(flat(nodes), parent).map((each) => child(each, parent, enclosing));
}

function image(node: Element, enclosing: OutlineEntry | undefined): ImageNode<ImageSrc> {
  return {
    _tag: 'Image',
    style: styleOf(node),
    render: renderOf(node, bookmarkOf(node, enclosing)),
    placement: placementOf(node, false),
    image: sourceOf(node),
  };
}

function view(
  node: Element,
  enclosing: OutlineEntry | undefined,
  background: ImageSrc | undefined,
): ViewNode<ImageSrc> {
  const bookmark = bookmarkOf(node, enclosing);
  const inner = bookmark ?? enclosing;
  return {
    _tag: 'View',
    style: styleOf(node),
    render: renderOf(node, bookmark),
    placement: placementOf(node),
    background,
    content: contentOf(node, inner, (nodes) => children(nodes, node.tag, inner)),
  };
}

function page(node: Element): Page<ImageSrc> {
  const bookmark = bookmarkOf(node, undefined);
  return {
    props: node.props as PageProps,
    style: styleOf(node),
    render: renderOf(node, bookmark),
    children: children(node.children, 'page', bookmark),
  };
}

export function tree(nodes: ReadonlyArray<Renderer.ServerNode>): Tree<ImageSrc> {
  const [document, ...rest] = elements(flat(nodes), 'template');
  if (document === undefined || rest.length > 0 || document.tag !== 'document') {
    throw new Error('A PDF template renders one document element');
  }
  return {
    props: document.props as DocumentProps,
    pages: elements(flat(document.children), 'document').map((each) =>
      page(expect('page', each, 'document')),
    ),
  };
}
