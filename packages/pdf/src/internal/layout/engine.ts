// Ported from react-pdf's layout (packages/layout/src: steps/resolvePageSizes,
// steps/resolveStyles, steps/resolvePagePaddings, steps/resolvePercentHeight,
// steps/resolveInheritance, steps/resolveDimensions, steps/resolvePercentRadius,
// steps/resolveOrigins, steps/resolveZIndex, yoga and node), MIT License, Copyright (c)
// 2017-present Diego Muracciole.

import * as Effect from 'effect/Effect';

import { type Yoga, loadYoga, type Node as YogaNode } from '#yoga';

let loading: Promise<Yoga> | undefined;

export const loadEngine: Effect.Effect<Yoga> = Effect.promise(() => (loading ??= loadYoga())).pipe(
  Effect.tapDefect(() =>
    Effect.sync(() => {
      loading = undefined;
    }),
  ),
);

export function openNodes(yoga: Yoga) {
  const config = yoga.Config.create();
  config.setPointScaleFactor(0);
  const nodes: Array<YogaNode> = [];
  return {
    create: () => {
      const node = yoga.Node.createWithConfig(config);
      nodes.push(node);
      return node;
    },
    free: () => {
      for (const node of nodes) {
        node.free();
      }
      config.free();
    },
  };
}
