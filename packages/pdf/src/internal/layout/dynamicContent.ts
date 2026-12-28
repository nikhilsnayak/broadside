// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-pdf: packages/layout/src/steps/resolvePagination.ts

import * as Effect from 'effect/Effect';

import type { PageNumbers } from '../../Pdf.ts';
import type { Dynamic, Node, Phrase } from '../tree/nodes.ts';
import type { Flow, FlowView } from './flow.ts';
import { layOutPage } from './layOutPage.ts';
import type { Sheet } from './preparePage.ts';
import { restyleView } from './restyle.ts';
import type { Styled, StyledText, StyledView } from './styled.ts';
import { styleNodes, styleParagraph } from './styleNode.ts';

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

interface Place<E> extends Context<E> {
  readonly nested: boolean;
}

export function hasDynamic(node: Flow): boolean {
  switch (node._tag) {
    case 'View':
      return node.dynamic !== undefined || node.children.some(hasDynamic);
    case 'Text':
      return node.dynamic !== undefined;
    case 'Image':
      return false;
  }
}

function keepsOutput<E>({ page, nested }: Place<E>, dynamic: Dynamic) {
  return page._tag === 'Splitting' && dynamic.nested && !nested;
}

const resolveText = Effect.fnUntraced(function* <E>(place: Place<E>, node: StyledText) {
  const { dynamic, style, paragraph } = node;
  if (dynamic === undefined || keepsOutput(place, dynamic)) {
    return node;
  }
  const { resolver, sheet, page, nested } = place;
  const pageWidth = sheet.scope.container.width;
  const phrases = yield* resolver.phrases({ dynamic, page, pageWidth });

  return {
    ...node,
    dynamic: { ...dynamic, nested },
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

  return styleNodes(sheet.scope, nodes, style);
});

const resolveView = Effect.fnUntraced(function* <E>(place: Place<E>, node: StyledView) {
  const { dynamic } = node;
  if (dynamic !== undefined && keepsOutput(place, dynamic)) {
    return node;
  }
  const { nested } = place;
  const children = yield* childrenOf(place, node);
  const inside = { ...place, nested: nested || dynamic !== undefined };
  const resolved = yield* Effect.forEach(children, (child) => resolveNode(inside, child), {
    concurrency: 1,
  });

  return {
    ...node,
    dynamic: dynamic && { ...dynamic, nested },
    children: resolved,
  };
});

function resolveNode<E>(place: Place<E>, node: Styled): Effect.Effect<Styled, E> {
  switch (node._tag) {
    case 'View':
      return resolveView(place, node);
    case 'Text':
      return resolveText(place, node);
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
  const { sheet, page } = context;
  const styled = restyleView(flow, page._tag === 'Final' ? 'belowFloats' : 'fresh');
  const root = yield* resolveView({ ...context, nested: false }, styled);
  if (page._tag === 'Final') {
    const height = sheet.height === undefined ? undefined : flow.box.height;

    return yield* layOutPage(sheet, root, height);
  }
  return yield* layOutPage(sheet, root, undefined);
});
