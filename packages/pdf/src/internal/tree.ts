// Link substitution and link styles ported from react-pdf's layout
// (packages/layout/src/steps/resolveLinkSubstitution, steps/resolveStyles), MIT License,
// Copyright (c) 2017-present Diego Muracciole.

import type { Renderer } from 'effect/ui';

import type { DocumentProps, HitSlop, LinkProps, PageProps, Style, TextProps } from '../Pdf.ts';

export interface Link {
  readonly target: string | undefined;
  readonly hitSlop: HitSlop | undefined;
}

export interface RenderProps {
  readonly debug: boolean;
  readonly id: string | undefined;
  readonly link: Link | undefined;
}

export type Hyphenation = Pick<TextProps, 'hyphenationCallback' | 'hyphenationPenalty'>;

export type Node = ViewNode | TextNode;

export interface ViewNode {
  readonly _tag: 'View';
  readonly style: Style | undefined;
  readonly render: RenderProps;
  readonly children: ReadonlyArray<Node>;
}

export interface TextNode {
  readonly _tag: 'Text';
  readonly style: Style | undefined;
  readonly hyphenation: Hyphenation;
  readonly render: RenderProps;
  readonly children: ReadonlyArray<string | TextNode>;
}

export interface Page {
  readonly props: Omit<PageProps, 'id' | 'debug'>;
  readonly style: Style | undefined;
  readonly render: RenderProps;
  readonly children: ReadonlyArray<Node>;
}

export interface Tree {
  readonly props: DocumentProps;
  readonly pages: ReadonlyArray<Page>;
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
  const { src, href } = node.props as LinkProps;
  return {
    _tag: 'Text',
    style: { ...linkStyle, ...styleOf(node) },
    hyphenation: {},
    render: renderOf(node, { target: src || href, hitSlop: undefined }),
    children: content(flat(node.children), 'link inside a text'),
  };
};

const isText = (node: Leaf) => node._tag === 'Element' && node.tag === 'text';

const link = (node: Element): ViewNode => {
  const { src, href, hitSlop } = node.props as LinkProps;
  const nodes = flat(node.children);
  const wraps =
    nodes.every((each) => each._tag === 'Text') ||
    (!nodes.every(isText) && nodes.every((each) => each._tag === 'Text' || isText(each)));
  return {
    _tag: 'View',
    style: { ...linkStyle, ...styleOf(node) },
    render: renderOf(node, { target: typeof src === 'string' ? src : href, hitSlop }),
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

const child = (node: Element, parent: string): Node => {
  switch (node.tag) {
    case 'text':
      return text(node);
    case 'view':
      return view(node);
    case 'link':
      return link(node);
    default:
      throw new Error(`A ${parent} holds view, text and link elements, not ${node.tag}`);
  }
};

const children = (node: Element, parent: string) =>
  elements(flat(node.children), parent).map((each) => child(each, parent));

const view = (node: Element): ViewNode => ({
  _tag: 'View',
  style: styleOf(node),
  render: renderOf(node),
  children: children(node, 'view'),
});

const page = (node: Element): Page => ({
  props: node.props as PageProps,
  style: styleOf(node),
  render: renderOf(node),
  children: children(node, 'page'),
});

export const tree = (nodes: ReadonlyArray<Renderer.ServerNode>): Tree => {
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
