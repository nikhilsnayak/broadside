// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - Effect: packages/effect/src/ui/internal/headFold.ts

import type { Head } from 'effect/ui';

interface Folding<E, H> {
  readonly combine: (
    node: Head.Tree<E>,
    children: ReadonlyArray<H>,
    conflicted: ReadonlySet<string>,
  ) => H;
  readonly slots: (head: H) => ReadonlyMap<string, string>;
  readonly reducer: (entry: E) => ((below: H) => H) | undefined;
}

type Slot =
  | {
      readonly _tag: 'Agreed';
      readonly signature: string;
      readonly paths: ReadonlyArray<string>;
    }
  | { readonly _tag: 'Conflicted'; readonly paths: ReadonlyArray<string> };

type Slots = ReadonlyMap<string, Slot>;

interface Folded<H> {
  readonly head: H;
  readonly slots: Slots;
}

function pathOf(tree: Head.Tree<unknown>): string {
  return tree.path ?? '';
}

function byPath(a: Head.Tree<unknown>, b: Head.Tree<unknown>): number {
  const x = pathOf(a);
  const y = pathOf(b);
  if (x === y) {
    return 0;
  }
  return x < y ? -1 : 1;
}

function ambiguousOrder(path: string): Error {
  return new Error(
    `Head: two siblings ${path === '' ? 'have no path' : `share the path ${path}`}, ` +
      'so their order is ambiguous. Give each sibling with head entries its own path',
  );
}

function mergeSlot(siblings: ReadonlyArray<Slot>): Slot {
  const paths = siblings.flatMap((slot) => slot.paths);
  const [first] = siblings;
  const agreed =
    first?._tag === 'Agreed' &&
    siblings.every((slot) => slot._tag === 'Agreed' && slot.signature === first.signature);
  return agreed
    ? { _tag: 'Agreed', signature: first.signature, paths }
    : { _tag: 'Conflicted', paths };
}

function mergeSlots(children: ReadonlyArray<Slots>): Slots {
  const siblings = new Map<string, Array<Slot>>();
  for (const [name, slot] of children.flatMap((slots) => [...slots])) {
    const sameName = siblings.get(name);
    if (sameName === undefined) {
      siblings.set(name, [slot]);
    } else {
      sameName.push(slot);
    }
  }
  return new Map([...siblings].map(([name, slots]) => [name, mergeSlot(slots)]));
}

function conflictsIn(slots: Slots): ReadonlyMap<string, Slot> {
  return new Map([...slots].filter(([, slot]) => slot._tag === 'Conflicted'));
}

function reduceHead<E, H>(node: Head.Tree<E>, combined: H, reducer: Folding<E, H>['reducer']): H {
  let head = combined;
  for (const entry of node.entries) {
    const reduce = reducer(entry);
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
  return head;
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

  const foldNode = (node: Head.Tree<E>, children: ReadonlyArray<Folded<H>>): Folded<H> => {
    const merged = mergeSlots(children.map((child) => child.slots));
    const conflicts = conflictsIn(merged);
    const combined = folding.combine(
      node,
      children.map((child) => child.head),
      new Set(conflicts.keys()),
    );
    const head = reduceHead(node, combined, folding.reducer);
    const before = folding.slots(combined);
    const after = head === combined ? before : folding.slots(head);
    const slots = new Map(conflicts);
    for (const [name, signature] of after) {
      const unchanged = before.get(name) === signature;
      const inherited = unchanged ? merged.get(name)?.paths : undefined;
      slots.set(name, { _tag: 'Agreed', signature, paths: inherited ?? [pathOf(node)] });
    }
    return { head, slots };
  };

  const visit = (node: Head.Tree<E>): Folded<H> => {
    const children: Array<Folded<H>> = [];
    let previousPath: string | undefined;
    for (const child of node.children.toSorted(byPath)) {
      const folded = visit(child);
      if (folded === nothing) {
        continue;
      }
      const path = pathOf(child);
      if (path === previousPath) {
        throw ambiguousOrder(path);
      }
      previousPath = path;
      children.push(folded);
    }
    return node.entries.length === 0 && children.length < 2
      ? (children[0] ?? nothing)
      : foldNode(node, children);
  };

  const root = visit(tree);
  if (onConflict !== undefined) {
    const conflicts = [...conflictsIn(root.slots)].toSorted(([a], [b]) => (a < b ? -1 : 1));
    for (const [name, { paths }] of conflicts) {
      onConflict(name, [...new Set(paths)].toSorted());
    }
  }
  return root.head;
}
