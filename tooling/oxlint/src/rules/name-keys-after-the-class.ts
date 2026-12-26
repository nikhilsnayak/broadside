import { defineRule, type ESTree } from 'vite-plus/lint/plugins';

import { memberName, objectName, type Node } from '#lib/ast.ts';

const keyedServices = new Set(['Command', 'Query']);

const domainKey = /^[A-Z][\dA-Za-z]*\/(?<name>[A-Z][\dA-Za-z]*)$/u;

function literalKey(call: ESTree.CallExpression, callee: Node, method: string) {
  const kind = objectName(callee) ?? '';
  const [key] = call.arguments;
  return keyedServices.has(kind) &&
    memberName(callee) === method &&
    key?.type === 'Literal' &&
    typeof key.value === 'string'
    ? { kind, key }
    : undefined;
}

export const nameKeysAfterTheClass = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: { keyByName: 'Key this {{kind}} `<Domain>/{{name}}`, after its name.' },
  },
  create: (context) => {
    const check = (id: Node | null, keyed: ReturnType<typeof literalKey>) => {
      if (
        id?.type !== 'Identifier' ||
        keyed === undefined ||
        domainKey.exec(keyed.key.value)?.groups?.name === id.name
      ) {
        return;
      }

      context.report({
        node: keyed.key,
        messageId: 'keyByName',
        data: { kind: keyed.kind, name: id.name },
      });
    };

    return {
      VariableDeclarator: ({ id, init }) => {
        if (init?.type === 'CallExpression') {
          check(id, literalKey(init, init.callee, 'make'));
        }
      },
      ClassDeclaration: ({ id, superClass }) => {
        if (superClass?.type === 'CallExpression' && superClass.callee.type === 'CallExpression') {
          check(id, literalKey(superClass, superClass.callee.callee, 'Service'));
        }
      },
    };
  },
});
