// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/steps/resolveInheritance.ts,
//   packages/layout/src/steps/resolveStyles.ts, packages/layout/src/text/getAttributedString.ts

import type { FontStack } from '../font/fontLoader.ts';
import type { Hyphenate } from '../hyphenation/hyphenate.ts';
import type { ResolvedStyle } from '../style/resolvedStyle.ts';
import { resolveStyle } from '../style/resolveStyle.ts';
import type { Container } from '../style/units.ts';
import type { Inline } from '../text/fragments.ts';
import type { Hyphenation, InlineImage, Node, OutlineEntry, Phrase, Span } from '../tree/nodes.ts';
import { inherit, inheritable, inheritableInText } from './inheritStyle.ts';
import type { Styled } from './styled.ts';
import type { Paragraph } from './textParagraph.ts';

export interface Scope {
  readonly container: Container;
  readonly hyphenate: Hyphenate;
  readonly fontStack: FontStack;
  readonly missingCharacter: string | undefined;
}

type InlineChild = Inline['children'][number];

function styleInlineImage(container: Container, { style, image }: InlineImage): InlineChild {
  const { width, height } = resolveStyle(container, style);
  return {
    _tag: 'Attachment',
    width: typeof width === 'number' ? width : undefined,
    height: typeof height === 'number' ? height : undefined,
    image,
  };
}

function styleSpan(
  container: Container,
  span: Pick<Span, 'link' | 'children'>,
  inherited: Pick<Inline, 'style' | 'link'>,
): Inline {
  const link = inherited.link || span.link?.target;
  const style =
    span.link === undefined ? inherited.style : inherit({}, inherited.style, inheritable);
  return {
    _tag: 'Inline',
    style,
    link,
    children: span.children.map((child): InlineChild => {
      if (typeof child === 'string') {
        return child;
      }
      if (child._tag === 'Image') {
        return styleInlineImage(container, child);
      }
      const childStyle = inherit(resolveStyle(container, child.style), style, inheritableInText);
      return styleSpan(container, child, { style: childStyle, link });
    }),
  };
}

function bookmarksOf(phrases: ReadonlyArray<Phrase>): ReadonlyArray<OutlineEntry> {
  return phrases.flatMap((phrase) => {
    if (typeof phrase === 'string') {
      return [];
    }
    const own = phrase.bookmark === undefined ? [] : [phrase.bookmark];
    return phrase._tag === 'Span' ? [...own, ...bookmarksOf(phrase.children)] : own;
  });
}

export function styleParagraph(
  { container, hyphenate, fontStack, missingCharacter }: Scope,
  phrases: ReadonlyArray<Phrase>,
  { style, hyphenation }: { readonly style: ResolvedStyle; readonly hyphenation: Hyphenation },
): Paragraph {
  return {
    inline: styleSpan(
      container,
      { link: undefined, children: phrases },
      { style, link: undefined },
    ),
    hyphenation,
    hyphenate,
    fontStack,
    missingCharacter,
    bookmarks: bookmarksOf(phrases),
    from: undefined,
  };
}

function styleNode(scope: Scope, node: Node, parent: ResolvedStyle): Styled {
  const style = inherit(resolveStyle(scope.container, node.style), parent, inheritable);
  const frame = {
    style,
    meta: node.meta,
    placement: node.placement,
    corners: undefined,
    clearance: undefined,
    pinned: undefined,
  };
  if (node._tag === 'Image') {
    return { _tag: 'Image', ...frame, image: node.image };
  }
  const dynamic = node.content._tag === 'Render' ? node.content.dynamic : undefined;
  if (node._tag === 'Text') {
    const phrases = node.content._tag === 'Children' ? node.content.children : [];
    return {
      _tag: 'Text',
      ...frame,
      dynamic,
      lineBreaks: node.lineBreaks,
      paragraph: styleParagraph(scope, phrases, { style, hyphenation: node.hyphenation }),
      typeset: undefined,
      split: 'whole',
      besideFloats: false,
    };
  }
  const children = node.content._tag === 'Children' ? node.content.children : [];
  return {
    _tag: 'View',
    ...frame,
    dynamic,
    background: node.background,
    split: false,
    children: styleNodes(scope, children, style),
  };
}

export function styleNodes(
  scope: Scope,
  nodes: ReadonlyArray<Node>,
  parent: ResolvedStyle,
): ReadonlyArray<Styled> {
  return parent.display === 'none'
    ? []
    : nodes
        .map((node) => styleNode(scope, node, parent))
        .filter(({ style }) => style.display !== 'none');
}
