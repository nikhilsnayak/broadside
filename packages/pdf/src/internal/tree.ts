// Link substitution and link styles ported from react-pdf's layout
// (packages/layout/src/steps/resolveLinkSubstitution, steps/resolveStyles), MIT License,
// Copyright (c) 2017-present Diego Muracciole.

import type { Renderer } from 'effect/ui';

import type {
  DocumentProps,
  HitSlop,
  ImageProps,
  LinkProps,
  PageProps,
  Style,
  TextProps,
} from '../Pdf.ts';
import type { LoadedImage } from './images.ts';

export interface Link {
  readonly target: string | undefined;
  readonly hitSlop: HitSlop | undefined;
}

export type ImageSrc = NonNullable<ImageProps['src']>;

export interface RenderProps {
  readonly debug: boolean;
  readonly id: string | undefined;
  readonly link: Link | undefined;
}

export type Hyphenation = Pick<TextProps, 'hyphenationCallback' | 'hyphenationPenalty'>;

export type Node<I = LoadedImage> = ViewNode<I> | TextNode | ImageNode<I>;

export interface ViewNode<I = LoadedImage> {
  readonly _tag: 'View';
  readonly style: Style | undefined;
  readonly render: RenderProps;
  readonly children: ReadonlyArray<Node<I>>;
}

export interface ImageNode<I = LoadedImage> {
  readonly _tag: 'Image';
  readonly style: Style | undefined;
  readonly render: RenderProps;
  readonly image: I;
}

export interface TextNode {
  readonly _tag: 'Text';
  readonly style: Style | undefined;
  readonly hyphenation: Hyphenation;
  readonly render: RenderProps;
  readonly children: ReadonlyArray<string | TextNode>;
}

export interface Page<I = LoadedImage> {
  readonly props: Omit<PageProps, 'id' | 'debug'>;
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

const none: RenderProps = { debug: false, id: undefined, link: undefined };

const linkStyle: Style = { color: 'blue', textDecoration: 'underline' };

const styleOf = (node: Element) => node.props['style'] as Style | undefined;

const renderOf = (node: Element, link?: Link): RenderProps => ({
  debug: Boolean(node.props['debug']),
  id: node.props['id'] as string | undefined,
  link,
});

const flat = (nodes: ReadonlyArray<Renderer.ServerNode>): ReadonlyArray<Leaf> =>
  nodes.flatMap((node) => (node._tag === 'Range' ? flat(node.children) : [node]));

const elements = (nodes: ReadonlyArray<Leaf>, parent: string): ReadonlyArray<Element> =>
  nodes.map((node) => {
    if (node._tag === 'Text') {
      throw new Error(
        parent === 'link'
          ? 'A link holds strings only alongside text elements'
          : 'Text must be inside a text or link element',
      );
    }
    return node;
  });

const expect = (tag: string, node: Element, parent: string) => {
  if (node.tag !== tag) {
    throw new Error(`A ${parent} holds ${tag} elements, not ${node.tag}`);
  }
  return node;
};

const content = (nodes: ReadonlyArray<Leaf>, parent: string): ReadonlyArray<string | TextNode> =>
  nodes.map((node) => {
    if (node._tag === 'Text') {
      return node.text;
    }
    switch (node.tag) {
      case 'text':
        return text(node);
      case 'link':
        return inlineLink(node);
      default:
        throw new Error(`A ${parent} holds strings, text and link elements, not ${node.tag}`);
    }
  });

const text = (node: Element): TextNode => {
  const { hyphenationCallback, hyphenationPenalty } = node.props as TextProps;
  return {
    _tag: 'Text',
    style: styleOf(node),
    hyphenation: { hyphenationCallback, hyphenationPenalty },
    render: renderOf(node),
    children: content(flat(node.children), 'text'),
  };
};

const inlineLink = (node: Element): TextNode => {
  const { src } = node.props as LinkProps;
  return {
    _tag: 'Text',
    style: { ...linkStyle, ...styleOf(node) },
    hyphenation: {},
    render: renderOf(node, { target: src || undefined, hitSlop: undefined }),
    children: content(flat(node.children), 'link inside a text'),
  };
};

const isText = (node: Leaf) => node._tag === 'Element' && node.tag === 'text';

const link = (node: Element): ViewNode<ImageSrc> => {
  const { src, hitSlop } = node.props as LinkProps;
  const nodes = flat(node.children);
  const wraps =
    nodes.every((each) => each._tag === 'Text') ||
    (!nodes.every(isText) && nodes.every((each) => each._tag === 'Text' || isText(each)));
  return {
    _tag: 'View',
    style: { ...linkStyle, ...styleOf(node) },
    render: renderOf(node, { target: src || undefined, hitSlop }),
    children: wraps
      ? [
          {
            _tag: 'Text',
            style: undefined,
            hyphenation: {},
            render: none,
            children: content(nodes, 'link'),
          },
        ]
      : elements(nodes, 'link').map((each) => child(each, 'link')),
  };
};

const child = (node: Element, parent: string): Node<ImageSrc> => {
  switch (node.tag) {
    case 'text':
      return text(node);
    case 'view':
      return view(node);
    case 'link':
      return link(node);
    case 'image':
      return image(node);
    default:
      throw new Error(`A ${parent} holds view, text, link and image elements, not ${node.tag}`);
  }
};

const children = (node: Element, parent: string) =>
  elements(flat(node.children), parent).map((each) => child(each, parent));

const image = (node: Element): ImageNode<ImageSrc> => {
  if (node.children.length > 0) {
    throw new Error('An image holds no children');
  }
  const { src } = node.props as ImageProps;
  if (src === undefined) {
    throw new Error('An image needs a src');
  }
  return { _tag: 'Image', style: styleOf(node), render: renderOf(node), image: src };
};

const view = (node: Element): ViewNode<ImageSrc> => ({
  _tag: 'View',
  style: styleOf(node),
  render: renderOf(node),
  children: children(node, 'view'),
});

const page = (node: Element): Page<ImageSrc> => ({
  props: node.props as PageProps,
  style: styleOf(node),
  render: renderOf(node),
  children: children(node, 'page'),
});

export const tree = (nodes: ReadonlyArray<Renderer.ServerNode>): Tree<ImageSrc> => {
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
};
