// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/steps/resolveBookmarks.ts,
//   packages/layout/src/steps/resolveLinkSubstitution.ts,
//   packages/layout/src/steps/resolveStyles.ts

import type { Renderer } from 'effect/ui';

import type {
  ImageBackgroundProps,
  ImageProps,
  LinkProps,
  Style,
  TextProps,
  ViewProps,
} from '../../Pdf.ts';
import {
  bookmarkOf,
  metaOf,
  placementOf,
  propsWithSrc,
  styleOf,
  withArticle,
  type Element,
} from './elementProps.ts';
import type {
  Content,
  ImageNode,
  ImageSrc,
  InlineImage,
  Node,
  OutlineEntry,
  Page,
  Phrase,
  Span,
  TextNode,
  Tree,
  ViewNode,
} from './nodes.ts';

type ServerNodes = ReadonlyArray<Renderer.ServerNode>;

type Leaf = Exclude<Renderer.ServerNode, { readonly _tag: 'Range' }>;

const linkStyle: Style = { color: 'blue', textDecoration: 'underline' };

const defaultMinimumLines = 2;

export function readTree(nodes: ServerNodes): Tree<ImageSrc> {
  const [document, ...rest] = elementsOf(nodes, 'template');
  if (document === undefined || rest.length > 0 || document.tag !== 'document') {
    throw new Error('A PDF template renders one document element');
  }
  return {
    props: document.props,
    pages: elementsOf(document.children, 'document').map(readPage),
  };
}

function readPage(element: Element): Page<ImageSrc> {
  if (element.tag !== 'page') {
    throw new Error(`A document holds page elements, not ${element.tag}`);
  }
  const bookmark = bookmarkOf(element, undefined);
  return {
    props: element.props,
    style: styleOf(element),
    meta: metaOf(element, bookmark),
    children: nodesOf(element.children, 'page', bookmark),
  };
}

export function nodesOf(
  nodes: ServerNodes,
  parent: string,
  enclosing: OutlineEntry | undefined,
): ReadonlyArray<Node<ImageSrc>> {
  return elementsOf(nodes, parent).map((element) => {
    switch (element.tag) {
      case 'text':
        return readText(element, enclosing);
      case 'view':
        return readView(element, enclosing, undefined);
      case 'imageBackground':
        return readView(element, enclosing, propsWithSrc<ImageBackgroundProps>(element).src);
      case 'link':
        return readLink(element, enclosing);
      case 'image':
        return readImage(element, enclosing);
      default:
        throw new Error(
          `${withArticle(parent)} holds view, text, link, image and imageBackground elements, not ${element.tag}`,
        );
    }
  });
}

function readView(
  element: Element,
  enclosing: OutlineEntry | undefined,
  background: ImageSrc | undefined,
): ViewNode<ImageSrc> {
  const bookmark = bookmarkOf(element, enclosing);
  const childBookmark = bookmark ?? enclosing;
  return {
    _tag: 'View',
    style: styleOf(element),
    meta: metaOf(element, bookmark),
    placement: placementOf(element),
    background,
    content: contentOf(element, childBookmark, () =>
      nodesOf(element.children, element.tag, childBookmark),
    ),
  };
}

function readText(element: Element, enclosing: OutlineEntry | undefined): TextNode<ImageSrc> {
  const { hyphenationCallback, hyphenationPenalty, orphans, widows } = element.props as TextProps;
  const bookmark = bookmarkOf(element, enclosing);
  const childBookmark = bookmark ?? enclosing;
  return {
    _tag: 'Text',
    style: styleOf(element),
    hyphenation: { hyphenationCallback, hyphenationPenalty },
    meta: metaOf(element, bookmark),
    placement: placementOf(element),
    lineBreaks: {
      orphans: orphans || defaultMinimumLines,
      widows: widows || defaultMinimumLines,
    },
    content: contentOf(element, childBookmark, () =>
      phrasesOf(element.children, 'text', childBookmark),
    ),
  };
}

function contentOf<Child>(
  element: Element,
  childBookmark: OutlineEntry | undefined,
  readChildren: () => ReadonlyArray<Child>,
): Content<Child> {
  const { render } = element.props as ViewProps | TextProps;
  if (render === undefined) {
    return { _tag: 'Children', children: readChildren() };
  }
  if (element.children.length > 0) {
    throw new Error(`${withArticle(element.tag)} with render holds no children`);
  }
  return { _tag: 'Render', dynamic: { render, parent: childBookmark, nested: false } };
}

function readImage(element: Element, enclosing: OutlineEntry | undefined): ImageNode<ImageSrc> {
  return {
    _tag: 'Image',
    style: styleOf(element),
    meta: metaOf(element, bookmarkOf(element, enclosing)),
    placement: placementOf(element),
    image: imageSrcOf(element),
  };
}

function imageSrcOf(element: Element) {
  if (element.children.length > 0) {
    throw new Error('An image holds no children');
  }
  return propsWithSrc<ImageProps>(element).src;
}

function readLink(element: Element, enclosing: OutlineEntry | undefined): ViewNode<ImageSrc> {
  const { src, hitSlop } = propsWithSrc<LinkProps>(element);
  const bookmark = bookmarkOf(element, enclosing);
  const childBookmark = bookmark ?? enclosing;
  return {
    _tag: 'View',
    style: { ...linkStyle, ...styleOf(element) },
    meta: metaOf(element, bookmark, { target: src || undefined, hitSlop }),
    placement: placementOf(element),
    background: undefined,
    content: {
      _tag: 'Children',
      children: isTextLink(element)
        ? [plainText(phrasesOf(element.children, 'link', childBookmark))]
        : nodesOf(element.children, 'link', childBookmark),
    },
  };
}

function isTextLink(link: Element) {
  const leaves = leavesOf(link.children);
  const isString = (leaf: Leaf) => leaf._tag === 'Text';
  const isTextElement = (leaf: Leaf) => leaf._tag === 'Element' && leaf.tag === 'text';
  return (
    leaves.length === 0 ||
    (leaves.some(isString) && leaves.every((leaf) => isString(leaf) || isTextElement(leaf)))
  );
}

function plainText(phrases: ReadonlyArray<Phrase<ImageSrc>>): TextNode<ImageSrc> {
  return {
    _tag: 'Text',
    style: undefined,
    hyphenation: {},
    meta: { debug: false, id: undefined, link: undefined, bookmark: undefined },
    placement: { _tag: 'Flowing', break: false, wrap: true, minPresenceAhead: 0 },
    lineBreaks: { orphans: defaultMinimumLines, widows: defaultMinimumLines },
    content: { _tag: 'Children', children: phrases },
  };
}

export function phrasesOf(
  nodes: ServerNodes,
  parent: string,
  enclosing: OutlineEntry | undefined,
): ReadonlyArray<Phrase<ImageSrc>> {
  return leavesOf(nodes).map((leaf) => {
    if (leaf._tag === 'Text') {
      return leaf.text;
    }
    switch (leaf.tag) {
      case 'text':
        return readSpan(leaf, enclosing);
      case 'link':
        return readInlineLink(leaf, enclosing);
      case 'image':
        return readInlineImage(leaf, enclosing);
      default:
        throw new Error(
          `${withArticle(parent)} holds strings, text, link and image elements, not ${leaf.tag}`,
        );
    }
  });
}

function readSpan(element: Element, enclosing: OutlineEntry | undefined): Span<ImageSrc> {
  if ((element.props as TextProps).render !== undefined) {
    throw new Error("A nested text can't have render");
  }
  const bookmark = bookmarkOf(element, enclosing);
  return {
    _tag: 'Span',
    style: styleOf(element),
    link: undefined,
    bookmark,
    children: phrasesOf(element.children, 'text', bookmark ?? enclosing),
  };
}

function readInlineLink(element: Element, enclosing: OutlineEntry | undefined): Span<ImageSrc> {
  const { src } = propsWithSrc<LinkProps>(element);
  const bookmark = bookmarkOf(element, enclosing);
  return {
    _tag: 'Span',
    style: { ...linkStyle, ...styleOf(element) },
    link: { target: src || undefined, hitSlop: undefined },
    bookmark,
    children: phrasesOf(element.children, 'link inside a text', bookmark ?? enclosing),
  };
}

function readInlineImage(
  element: Element,
  enclosing: OutlineEntry | undefined,
): InlineImage<ImageSrc> {
  return {
    _tag: 'Image',
    style: styleOf(element),
    bookmark: bookmarkOf(element, enclosing),
    image: imageSrcOf(element),
  };
}

export function childNodes(nodes: ServerNodes) {
  return leavesOf(nodes).flatMap((leaf) => (leaf._tag === 'Element' ? leaf.children : []));
}

function elementsOf(nodes: ServerNodes, parent: string): ReadonlyArray<Element> {
  return leavesOf(nodes).map((leaf) => {
    if (leaf._tag === 'Text') {
      throw new Error(
        parent === 'link'
          ? 'A link holds strings only alongside text elements'
          : 'Text must be inside a text or link element',
      );
    }
    return leaf;
  });
}

function leavesOf(nodes: ServerNodes): ReadonlyArray<Leaf> {
  return nodes.flatMap((node) => (node._tag === 'Range' ? leavesOf(node.children) : [node]));
}
