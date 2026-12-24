export interface Line {
  readonly description: string;
  readonly quantity: number;
  readonly cents: number;
}

const services = [
  'Design review',
  'Component build',
  'Accessibility audit',
  'Performance pass',
  'Content migration',
  'QA session',
];

export const invoice = {
  number: 'INV-2026-0142',
  issued: 'December 14, 2026',
  due: 'January 13, 2027',
  from: ['Acme Studio', '1 Example Street', 'Springfield'],
  to: ['Globex Labs', '42 Sample Road', 'Shelbyville'],
  lines: Array.from({ length: 36 }, (_, index): Line => ({
    description: `${services[index % services.length]}, week ${Math.floor(index / 3) + 1}`,
    quantity: (index % 4) + 1,
    cents: 12000 + (index % 5) * 2500,
  })),
  taxRate: 0.2,
};

export function money(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

export function amount(line: Line) {
  return line.quantity * line.cents;
}

export const subtotal = invoice.lines.reduce((sum, line) => sum + amount(line), 0);

export const tax = Math.round(subtotal * invoice.taxRate);

export function pageOf(pageNumber: number, totalPages: number) {
  return `Page ${pageNumber} of ${totalPages}`;
}
