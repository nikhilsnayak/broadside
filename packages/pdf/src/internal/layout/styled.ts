// Ported from react-pdf's layout (packages/layout/src: steps/resolvePageSizes,
// steps/resolveStyles, steps/resolvePagePaddings, steps/resolvePercentHeight,
// steps/resolveInheritance, steps/resolveDimensions, steps/resolvePercentRadius,
// steps/resolveOrigins, steps/resolveZIndex, yoga and node), MIT License, Copyright (c)
// 2017-present Diego Muracciole.

import type { FontStack } from '../font/fontLoader.ts';
import type { Hyphenate } from '../hyphenation/hyphenate.ts';
import type { LoadedImage } from '../image/loadedImage.ts';
import type { ResolvedStyle } from '../style/resolvedStyle.ts';
import { resolveStyle } from '../style/resolveStyle.ts';
import type { Container } from '../style/units.ts';
import type { Inline } from '../text/fragments.ts';
import type {
  NodeMeta,
  Placement,
  Dynamic,
  LineBreaks,
  Span,
  Hyphenation,
  Phrase,
  OutlineEntry,
  Node,
} from '../tree/nodes.ts';
import type { Corners, Spacing } from './box.ts';
import type { Paragraph, Typeset } from './textParagraph.ts';

interface StyledFrame {
  readonly style: ResolvedStyle;
  readonly meta: NodeMeta;
  readonly placement: Placement;
  readonly corners: Corners | undefined;
  readonly previousBox: Spacing | undefined;
}

export interface StyledView extends StyledFrame {
  readonly _tag: 'View';
  readonly dynamic: Dynamic | undefined;
  readonly background: LoadedImage | undefined;
  readonly children: ReadonlyArray<Styled>;
}

export interface StyledText extends StyledFrame {
  readonly _tag: 'Text';
  readonly dynamic: Dynamic | undefined;
  readonly lineBreaks: LineBreaks;
  readonly paragraph: Paragraph;
  readonly typeset: Omit<Typeset, 'paragraph'> | undefined;
  readonly split: boolean;
}

export interface StyledImage extends StyledFrame {
  readonly _tag: 'Image';
  readonly image: LoadedImage;
}

export type Styled = StyledView | StyledText | StyledImage;

const inheritable = [
  'color',
  'fontFamily',
  'fontSize',
  'fontStyle',
  'fontWeight',
  'hyphens',
  'letterSpacing',
  'opacity',
  'textDecoration',
  'textTransform',
  'lineHeight',
  'textAlign',
] as const satisfies ReadonlyArray<keyof ResolvedStyle>;

const inheritableInText = [...inheritable, 'backgroundColor'] as const;

function inherit(
  style: ResolvedStyle,
  from: ResolvedStyle,
  keys: ReadonlyArray<(typeof inheritableInText)[number]>,
): ResolvedStyle {
  const inherited: Record<string, unknown> = {};
  for (const key of keys) {
    if (key in from) {
      inherited[key] = from[key];
    }
  }
  const decoration =
    'textDecoration' in style
      ? [from.textDecoration, style.textDecoration]
          .filter((value) => value && value !== 'none')
          .join(' ')
      : from.textDecoration;
  return 'textDecoration' in style || 'textDecoration' in from
    ? { ...inherited, ...style, textDecoration: decoration }
    : { ...inherited, ...style };
}

function inline(
  container: Container,
  node: Pick<Span, 'link' | 'children'>,
  style: ResolvedStyle,
  parentLink: string | undefined,
): Inline {
  const link = parentLink || node.link?.target;
  const own = node.link === undefined ? style : inherit({}, style, inheritable);
  return {
    _tag: 'Inline',
    style: own,
    link,
    children: node.children.map((child): Inline['children'][number] => {
      if (typeof child === 'string') {
        return child;
      }
      if (child._tag === 'Image') {
        const { width, height } = resolveStyle(container, child.style);
        return {
          _tag: 'Attachment',
          width: typeof width === 'number' ? width : undefined,
          height: typeof height === 'number' ? height : undefined,
          image: child.image,
        };
      }
      return inline(
        container,
        child,
        inherit(resolveStyle(container, child.style), own, inheritableInText),
        link,
      );
    }),
  };
}

export interface Scope {
  readonly container: Container;
  readonly hyphenate: Hyphenate;
  readonly fontStack: FontStack;
  readonly missingCharacter: string | undefined;
}

export function paragraphOf(
  { container, hyphenate, fontStack, missingCharacter }: Scope,
  hyphenation: Hyphenation,
  children: ReadonlyArray<Phrase>,
  style: ResolvedStyle,
): Paragraph {
  return {
    inline: inline(container, { link: undefined, children }, style, undefined),
    hyphenation,
    hyphenate,
    fontStack,
    missingCharacter,
    bookmarks: bookmarksOf(children),
  };
}

function bookmarksOf(children: ReadonlyArray<Phrase>): ReadonlyArray<OutlineEntry> {
  return children.flatMap((child) =>
    typeof child === 'string'
      ? []
      : [
          ...(child.bookmark === undefined ? [] : [child.bookmark]),
          ...(child._tag === 'Span' ? bookmarksOf(child.children) : []),
        ],
  );
}

export function styled(scope: Scope, node: Node, parent: ResolvedStyle): Styled {
  const style = inherit(resolveStyle(scope.container, node.style), parent, inheritable);
  const frame = {
    style,
    meta: node.meta,
    placement: node.placement,
    corners: undefined,
    previousBox: undefined,
  };
  switch (node._tag) {
    case 'Image':
      return { _tag: 'Image', ...frame, image: node.image };
    case 'Text':
      return {
        _tag: 'Text',
        ...frame,
        dynamic: node.content._tag === 'Render' ? node.content.dynamic : undefined,
        lineBreaks: node.lineBreaks,
        paragraph: paragraphOf(
          scope,
          node.hyphenation,
          node.content._tag === 'Children' ? node.content.children : [],
          style,
        ),
        typeset: undefined,
        split: false,
      };
    case 'View':
      return {
        _tag: 'View',
        ...frame,
        dynamic: node.content._tag === 'Render' ? node.content.dynamic : undefined,
        background: node.background,
        children:
          node.content._tag === 'Children'
            ? node.content.children.map((child) => styled(scope, child, style))
            : [],
      };
  }
}
