import { type Flow, isFixed } from '../flow.ts';
import type { Split } from './split.ts';

export function placeFirstWhole(nodes: ReadonlyArray<Flow>): Split {
  const first = nodes.findIndex((node) => !isFixed(node));
  return {
    current: nodes.filter((node, index) => index <= first || isFixed(node)),
    next: nodes.filter((node, index) => index > first || isFixed(node)),
    oversized: nodes.slice(first, first + 1),
    hasContentOnThisPage: true,
  };
}

export function remainingWork(
  nodes: ReadonlyArray<Flow>,
  source: 'document' | 'render' = 'document',
): number {
  return nodes.reduce((total, node) => {
    if (node.placement._tag === 'Fixed') {
      return total;
    }
    const { wrap } = node.placement;
    const pendingProps = source === 'render' ? 0 : Number(node.placement.break) + Number(!wrap);
    return total + 1 + workInside(node, source) + pendingProps;
  }, 0);
}

function workInside(node: Flow, source: 'document' | 'render') {
  switch (node._tag) {
    case 'View':
      return remainingWork(node.children, node.dynamic === undefined ? source : 'render');
    case 'Text':
      return node.text.lines.length;
    case 'Image':
      return 0;
  }
}
