// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/node/hasDynamic.ts, packages/layout/src/node/isDynamic.ts,
//   packages/layout/src/node/renderDynamic.ts, packages/layout/src/steps/resolvePagination.ts

import * as Effect from 'effect/Effect';

import type { PageNumbers } from '../../Pdf.ts';
import type { Dynamic, Node, Phrase } from '../tree/nodes.ts';
import type { Flow, FlowView } from './flow.ts';
import { layOutPage } from './layOutPage.ts';
import type { Sheet } from './preparePage.ts';
import { restyleView } from './restyle.ts';
import type { Styled, StyledText, StyledView } from './styled.ts';
import { styleNode, styleParagraph } from './styleNode.ts';

export interface DynamicCall {
  readonly dynamic: Dynamic;
  readonly page: PageNumbers;
  readonly pageWidth: number;
}

export interface Resolver<E> {
  readonly nodes: (call: DynamicCall) => Effect.Effect<ReadonlyArray<Node>, E>;
  readonly phrases: (call: DynamicCall) => Effect.Effect<ReadonlyArray<Phrase>, E>;
}

interface Context<E> {
  readonly resolver: Resolver<E>;
  readonly sheet: Sheet;
  readonly page: PageNumbers;
}

function hasDynamic(node: Flow): boolean {
  switch (node._tag) {
    case 'View':
      return node.dynamic !== undefined || node.children.some(hasDynamic);
    case 'Text':
      return node.dynamic !== undefined;
    case 'Image':
      return false;
  }
}

const resolveText = Effect.fnUntraced(function* <E>(
  { resolver, sheet, page }: Context<E>,
  node: StyledText,
) {
  const { dynamic, style, paragraph } = node;
  if (dynamic === undefined) {
    return node;
  }
  const pageWidth = sheet.scope.container.width;
  const phrases = yield* resolver.phrases({ dynamic, page, pageWidth });

  return {
    ...node,
    paragraph: styleParagraph(sheet.scope, phrases, { style, hyphenation: paragraph.hyphenation }),
    typeset: undefined,
  };
});

const childrenOf = Effect.fnUntraced(function* <E>(
  { resolver, sheet, page }: Context<E>,
  { dynamic, style, children }: StyledView,
) {
  if (dynamic === undefined) {
    return children;
  }
  const pageWidth = sheet.scope.container.width;
  const nodes = yield* resolver.nodes({ dynamic, page, pageWidth });

  return nodes.map((node) => styleNode(sheet.scope, node, style));
});

const resolveView = Effect.fnUntraced(function* <E>(context: Context<E>, node: StyledView) {
  const children = yield* childrenOf(context, node);
  const resolved = yield* Effect.forEach(children, (child) => resolveNode(context, child), {
    concurrency: 1,
  });

  return { ...node, children: resolved };
});

function resolveNode<E>(context: Context<E>, node: Styled): Effect.Effect<Styled, E> {
  switch (node._tag) {
    case 'View':
      return resolveView(context, node);
    case 'Text':
      return resolveText(context, node);
    case 'Image':
      return Effect.succeed(node);
  }
}

export const resolveDynamicPage = Effect.fnUntraced(function* <E>(
  context: Context<E>,
  flow: FlowView,
) {
  if (!hasDynamic(flow)) {
    return flow;
  }
  const root = yield* resolveView(context, restyleView(flow));

  return yield* layOutPage(context.sheet, root, flow.box.height);
});
