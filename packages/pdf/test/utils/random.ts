export type Random = () => number;

export function documents(count: number) {
  return Array.from({ length: count }, (_, index) => index + 1);
}

export function randomFrom(seed: number): Random {
  let state = seed;
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

export function pick<Item>(random: Random, items: readonly [Item, ...Array<Item>]): Item {
  return items[Math.floor(random() * items.length)] ?? items[0];
}

export function several<Item>(random: Random, item: () => Item) {
  return Array.from({ length: 1 + Math.floor(random() * 3) }, item);
}

type Start = readonly [left: number, bottom: number];

export function overlaps(pages: ReadonlyArray<ReadonlyArray<Start>>) {
  return pages.flatMap((starts) =>
    starts.flatMap(([left, bottom], index) =>
      starts
        .slice(index + 1)
        .filter(
          ([otherLeft, otherBottom]) =>
            Math.abs(left - otherLeft) < 3 && Math.abs(bottom - otherBottom) < 9,
        ),
    ),
  ).length;
}
