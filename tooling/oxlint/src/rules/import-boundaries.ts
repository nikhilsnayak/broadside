import { posix, relative, resolve } from 'node:path';

import { defineRule } from 'vite-plus/lint/plugins';

import type { Node } from '#lib/ast.ts';

export const workspaceRoot = resolve(import.meta.dirname, '../../../..');

interface Boundary {
  readonly target: RegExp;
  readonly neverFrom: RegExp;
  readonly message: string;
}

const boundaries: ReadonlyArray<Boundary> = [
  {
    target: /^vendor\//u,
    neverFrom: /^/u,
    message: '`vendor/` is reference material. Never import from it.',
  },
  {
    target: /^node:/u,
    neverFrom: /^packages\/[^/]+\/src\//u,
    message: 'Packages use web-standard APIs. Reach a platform through an Effect service.',
  },
];

const barrel = /^(?:effect(?:\/[a-z-]+)*|@effect\/platform-[a-z-]+)$/u;

export const importBoundaries = defineRule({
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      forbidden: '{{message}}',
      barrel: 'Import the module, such as `effect/Effect`: `{{source}}` loads all it re-exports.',
    },
  },
  create: (context) => {
    const file = relative(workspaceRoot, context.filename);

    const check = (source: Node | null, isErased: boolean) => {
      if (source?.type !== 'Literal' || typeof source.value !== 'string') {
        return;
      }
      const target = source.value.startsWith('.')
        ? posix.join(posix.dirname(file), source.value)
        : source.value;
      for (const { target: guarded, neverFrom, message } of boundaries) {
        if (guarded.test(target) && neverFrom.test(file)) {
          context.report({ node: source, messageId: 'forbidden', data: { message } });
        }
      }
      if (!isErased && barrel.test(target)) {
        context.report({ node: source, messageId: 'barrel', data: { source: target } });
      }
    };

    return {
      ImportDeclaration: ({ importKind, source, specifiers }) => {
        check(
          source,
          importKind === 'type' ||
            (specifiers.length > 0 &&
              specifiers.every(
                (specifier) =>
                  specifier.type === 'ImportSpecifier' && specifier.importKind === 'type',
              )),
        );
      },
      ExportNamedDeclaration: ({ exportKind, source, specifiers }) => {
        check(
          source,
          exportKind === 'type' ||
            (specifiers.length > 0 &&
              specifiers.every((specifier) => specifier.exportKind === 'type')),
        );
      },
      ExportAllDeclaration: ({ exportKind, source }) => {
        check(source, exportKind === 'type');
      },
      ImportExpression: ({ source }) => {
        check(source, false);
      },
    };
  },
});
