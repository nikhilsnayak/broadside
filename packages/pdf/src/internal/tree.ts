import type { Renderer } from 'effect/ui';

import type { DocumentProps, PageProps, Style, TextProps } from '../Pdf.ts';

export type Node = ViewNode | TextNode;

export interface ViewNode {
  readonly _tag: 'View';
  readonly style: Style | undefined;
  readonly debug: boolean;
  readonly children: ReadonlyArray<Node>;
}

export interface TextNode {
  readonly _tag: 'Text';
  readonly style: Style | undefined;
  readonly props: TextProps;
  readonly children: ReadonlyArray<string | TextNode>;
}

export interface Page {
  readonly props: PageProps;
  readonly style: Style | undefined;
  readonly children: ReadonlyArray<Node>;
}

export interface Tree {
  readonly props: DocumentProps;
  readonly pages: ReadonlyArray<Page>;
}

type Element = Extract<Renderer.ServerNode, { readonly _tag: 'Element' }>;

const elements = (nodes: ReadonlyArray<Renderer.ServerNode>): ReadonlyArray<Element> =>
  nodes.flatMap((node) => {
    switch (node._tag) {
      case 'Element':
        return [node];
      case 'Range':
        return elements(node.children);
      case 'Text':
        throw new Error('Text must be inside a text element');
    }
  });

const expect = (tag: string, node: Element, parent: string) => {
  if (node.tag !== tag) {
    throw new Error(`A ${parent} holds ${tag} elements, not ${node.tag}`);
  }
  return node;
};

const content = (nodes: ReadonlyArray<Renderer.ServerNode>): ReadonlyArray<string | TextNode> =>
  nodes.flatMap((node) => {
    switch (node._tag) {
      case 'Text':
        return [node.text];
      case 'Range':
        return content(node.children);
      case 'Element':
        return [text(expect('text', node, 'text'))];
    }
  });

const text = (node: Element): TextNode => ({
  _tag: 'Text',
  style: node.props['style'] as Style | undefined,
  props: node.props as TextProps,
  children: content(node.children),
});

const child = (node: Element, parent: string): Node => {
  switch (node.tag) {
    case 'text':
      return text(node);
    case 'view':
      return view(node);
    default:
      throw new Error(`A ${parent} holds view and text elements, not ${node.tag}`);
  }
};

const view = (node: Element): ViewNode => ({
  _tag: 'View',
  style: node.props['style'] as Style | undefined,
  debug: Boolean(node.props['debug']),
  children: elements(node.children).map((each) => child(each, 'view')),
});

const page = (node: Element): Page => ({
  props: node.props as PageProps,
  style: node.props['style'] as Style | undefined,
  children: elements(node.children).map((each) => child(each, 'page')),
});

export const tree = (nodes: ReadonlyArray<Renderer.ServerNode>): Tree => {
  const [document, ...rest] = elements(nodes);
  if (document === undefined || rest.length > 0 || document.tag !== 'document') {
    throw new Error('A PDF template renders one document element');
  }
  return {
    props: document.props as DocumentProps,
    pages: elements(document.children).map((child) => page(expect('page', child, 'document'))),
  };
};
