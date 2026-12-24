// Ported from Effect's `effect/src/ui/internal/headFold.ts`,
// MIT License, Copyright (c) 2023 Effectful Technologies Inc.
import type { Head } from 'effect/ui';

export interface Folding<E, H> {
  readonly combine: (
    node: Head.Tree<E>,
    children: ReadonlyArray<H>,
    conflicted: ReadonlySet<string>,
  ) => H;
  readonly slots: (head: H) => ReadonlyMap<string, string>;
  readonly reducer: (entry: E) => ((below: H) => H) | undefined;
}

interface Slot {
  readonly signature: string | undefined;
  readonly paths: ReadonlyArray<string>;
}

interface Merging {
  signature: string | undefined;
  readonly paths: Array<string>;
}

interface Folded<H> {
  readonly head: H;
  readonly slots: ReadonlyMap<string, Slot>;
}

function pathOf(tree: Head.Tree<unknown>): string {
  return tree.path ?? '';
}

function byPath(a: Head.Tree<unknown>, b: Head.Tree<unknown>): number {
  const x = pathOf(a);
  const y = pathOf(b);
  return x < y ? -1 : x > y ? 1 : 0;
}

export function fold<E, H>(
  tree: Head.Tree<E>,
  folding: Folding<E, H>,
  onConflict: ((slot: string, paths: ReadonlyArray<string>) => void) | undefined,
): H {
  const nothing: Folded<H> = {
    head: folding.combine({ entries: [], children: [] }, [], new Set()),
    slots: new Map(),
  };
  const visit = (node: Head.Tree<E>): Folded<H> => {
    const below = node.children.length > 1 ? node.children.toSorted(byPath) : node.children;
    const children: Array<Folded<H>> = [];
    let last: string | undefined;
    for (const child of below) {
      const folded = visit(child);
      if (folded === nothing) {
        continue;
      }
      const path = pathOf(child);
      if (path === last) {
        throw new Error(
          `Head: two siblings ${path === '' ? 'have no path' : `share the path ${path}`}, ` +
            'so their order is ambiguous. Give each sibling with head entries its own path',
        );
      }
      last = path;
      children.push(folded);
    }
    if (node.entries.length === 0 && children.length < 2) {
      return children[0] ?? nothing;
    }
    const slots = new Map<string, Merging>();
    const conflicted = new Set<string>();
    for (const child of children) {
      for (const [slot, set] of child.slots) {
        let merged = slots.get(slot);
        if (merged === undefined) {
          merged = { signature: set.signature, paths: [...set.paths] };
          slots.set(slot, merged);
        } else {
          if (merged.signature !== set.signature) {
            merged.signature = undefined;
          }
          merged.paths.push(...set.paths);
        }
        if (merged.signature === undefined) {
          conflicted.add(slot);
        }
      }
    }
    const combined = folding.combine(
      node,
      children.map((child) => child.head),
      conflicted,
    );
    const before = folding.slots(combined);
    let head = combined;
    for (const entry of node.entries) {
      const reduce = folding.reducer(entry);
      if (reduce === undefined) {
        continue;
      }
      try {
        head = reduce(head);
      } catch (error) {
        if (node.onError === undefined) {
          throw error;
        }
        node.onError(error);
      }
    }
    const after = head === combined ? before : folding.slots(head);
    for (const [slot, set] of slots) {
      if (set.signature !== undefined && !after.has(slot)) {
        slots.delete(slot);
      }
    }
    const own = [pathOf(node)];
    for (const [slot, signature] of after) {
      const kept = before.get(slot) === signature ? slots.get(slot)?.paths : undefined;
      slots.set(slot, { signature, paths: kept ?? own });
    }
    return { head, slots };
  };
  const root = visit(tree);
  if (onConflict !== undefined) {
    for (const slot of [...root.slots.keys()].toSorted()) {
      const set = root.slots.get(slot);
      if (set !== undefined && set.signature === undefined) {
        onConflict(slot, [...new Set(set.paths)].toSorted());
      }
    }
  }
  return root.head;
}
