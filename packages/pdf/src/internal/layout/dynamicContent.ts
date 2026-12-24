// Ported from react-pdf's layout (packages/layout/src: steps/resolvePagination, node/shouldBreak,
// node/splitNode, node/getWrap, text/splitText, text/lineIndexAtHeight, page/getWrapArea and
// page/getContentArea), MIT License, Copyright (c) 2017-present Diego Muracciole.

import * as Effect from 'effect/Effect';

import type { PageNumbers } from '../../Pdf.ts';
import type { Dynamic, Node, Phrase } from '../tree/nodes.ts';
import { type FlowView, restyleView } from './flow.ts';
import type { Sheet } from './preparePage.ts';
import { relayout } from './relayout.ts';
import { type Item, childrenOf } from './splitNodes.ts';
import { type StyledView, type StyledText, type Styled, paragraphOf, styled } from './styled.ts';
import type { Typeset } from './textParagraph.ts';

export interface Resolver<E> {
  readonly view: (
    dynamic: Dynamic,
    page: PageNumbers,
    sheet: Sheet,
  ) => Effect.Effect<ReadonlyArray<Node>, E>;
  readonly text: (
    dynamic: Dynamic,
    page: PageNumbers,
    sheet: Sheet,
  ) => Effect.Effect<ReadonlyArray<Phrase>, E>;
}

export interface Laid {
  readonly sheet: Sheet;
  readonly flow: FlowView<Typeset>;
}

export function layOut(
  sheet: Sheet,
  root: StyledView,
  height: number | undefined,
): Effect.Effect<Laid> {
  return relayout(sheet, root, height).pipe(Effect.map((flow) => ({ sheet, flow })));
}

function isDynamic(node: Item): boolean {
  return node._tag !== 'Image' && (node.dynamic !== undefined || childrenOf(node).some(isDynamic));
}

function resolveText<E>(
  sheet: Sheet,
  resolver: Resolver<E>,
  page: PageNumbers,
  node: StyledText,
  dynamic: Dynamic,
): Effect.Effect<Styled, E> {
  return resolver.text(dynamic, page, sheet).pipe(
    Effect.map((children) => ({
      ...node,
      paragraph: paragraphOf(sheet.scope, node.paragraph.hyphenation, children, node.style),
      typeset: undefined,
    })),
  );
}

function resolveView<E>(
  sheet: Sheet,
  resolver: Resolver<E>,
  page: PageNumbers,
  node: StyledView,
): Effect.Effect<StyledView, E> {
  const resolved: Effect.Effect<ReadonlyArray<Styled>, E> = node.dynamic === undefined
    ? Effect.succeed(node.children)
    : resolver
        .view(node.dynamic, page, sheet)
        .pipe(Effect.map((nodes) => nodes.map((child) => styled(sheet.scope, child, node.style))));
  return resolved.pipe(
    Effect.flatMap((children) =>
      Effect.forEach(children, (child) => resolveNode(sheet, resolver, page, child), {
        concurrency: 1,
      }),
    ),
    Effect.map((children) => ({ ...node, children })),
  );
}

function resolveNode<E>(
  sheet: Sheet,
  resolver: Resolver<E>,
  page: PageNumbers,
  node: Styled,
): Effect.Effect<Styled, E> {
  switch (node._tag) {
    case 'View':
      return resolveView(sheet, resolver, page, node);
    case 'Text':
      return node.dynamic === undefined
        ? Effect.succeed(node)
        : resolveText(sheet, resolver, page, node, node.dynamic);
    case 'Image':
      return Effect.succeed(node);
  }
}

export const resolveDynamicPage = Effect.fnUntraced(function* <E>(
  resolver: Resolver<E>,
  page: PageNumbers,
  { sheet, flow }: Laid,
) {
  if (!isDynamic(flow)) {
    return { sheet, flow };
  }
  const root = yield* resolveView(sheet, resolver, page, restyleView(flow));

  return yield* layOut(sheet, root, flow.box.height);
});
