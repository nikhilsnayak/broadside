import type { Renderer } from 'effect/ui';

export type RangelessNode = Exclude<Renderer.ServerNode, { readonly _tag: 'Range' }>;

export type ElementNode = Extract<Renderer.ServerNode, { readonly _tag: 'Element' }>;

export function withoutRanges(
  nodes: ReadonlyArray<Renderer.ServerNode>,
): ReadonlyArray<RangelessNode> {
  return nodes.flatMap((node) => (node._tag === 'Range' ? withoutRanges(node.children) : [node]));
}

export function attributeOf(element: ElementNode, lowercaseName: string): string | undefined {
  return Object.entries(element.attrs).find(([name]) => name.toLowerCase() === lowercaseName)?.[1];
}
