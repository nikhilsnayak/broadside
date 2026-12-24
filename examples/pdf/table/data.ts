const products = ['Notebook', 'Pen set', 'Desk lamp', 'Mug', 'Tote bag', 'Stickers'] as const;

export const orders = Array.from({ length: 40 }, (_, index) => ({
  number: `A-${String(1001 + index)}`,
  product: products[index % products.length] ?? 'Notebook',
  quantity: (index % 5) + 1,
  cents: 1250 + ((index * 731) % 4000),
  shipped: index % 3 !== 0,
}));

export function money(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}
