// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-email: packages/react-email/src/components/container/container.tsx,
//   packages/react-email/src/components/section/section.tsx

export type Declarations = ReadonlyMap<string, string>;

function splitDeclarations(text: string): Array<string> {
  const out: Array<string> = [];
  let depth = 0;
  let quote: string | undefined;
  let start = 0;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (quote !== undefined) {
      if (char === quote) {
        quote = undefined;
      }
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === '(') {
      depth++;
    } else if (char === ')') {
      depth = Math.max(0, depth - 1);
    } else if (char === ';' && depth === 0) {
      out.push(text.slice(start, index));
      start = index + 1;
    }
  }
  out.push(text.slice(start));
  return out;
}

export function parseDeclarations(style: string | undefined): Map<string, string> {
  const declarations = new Map<string, string>();
  for (const piece of splitDeclarations(style ?? '')) {
    const declaration = piece.trim();
    if (declaration !== '') {
      const colon = declaration.indexOf(':');
      const property =
        colon === -1 ? declaration : declaration.slice(0, colon).trim().toLowerCase();
      declarations.set(property, declaration);
    }
  }
  return declarations;
}

export function joinDeclarations(declarations: Declarations): string | undefined {
  return declarations.size === 0 ? undefined : [...declarations.values()].join(';');
}

export function declarationValue(declaration: string): string {
  return declaration.slice(declaration.indexOf(':') + 1).trim();
}

export function splitPadding(style: string | undefined): {
  readonly tableStyle: string | undefined;
  readonly cellStyle: string | undefined;
} {
  const table = new Map<string, string>();
  const cell = new Map<string, string>();
  for (const [property, declaration] of parseDeclarations(style)) {
    (property.startsWith('padding') ? cell : table).set(property, declaration);
  }
  return { tableStyle: joinDeclarations(table), cellStyle: joinDeclarations(cell) };
}
