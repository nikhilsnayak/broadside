import {
  effectNative,
  recommended as effect,
  style as effectStyle,
} from '@effect/tsgo/oxlint-presets';
import type { OxlintConfig } from 'vite-plus/lint';

import plugin from './index.ts';

const nativeCollections =
  'Rendering runs per node and per glyph, and each Effect module a package imports adds to its startup, so it uses native collections.';

const portedControlFlow =
  'Ported modules keep the shape of the code they port, so the two can be compared side by side.';

const exhaustiveReturns =
  "Covered by TypeScript's `noImplicitReturns`, which knows exhaustive switches.";

const plainJson = 'Keys and reports are written from values the code made itself.';

const reasonsForOff = {
  'eslint/no-redeclare':
    'A schema and its type share a name, such as `const Todo` and `type Todo`.',
  'eslint/no-underscore-dangle': "`_tag` is Effect's discriminator.",
  'eslint/no-magic-numbers': 'PDF operators, font metrics and image formats are numbers.',
  'eslint/max-params': portedControlFlow,
  'eslint/max-lines': portedControlFlow,
  'eslint/max-lines-per-function': portedControlFlow,
  'eslint/max-depth': portedControlFlow,
  'eslint/no-nested-ternary': portedControlFlow,
  'eslint/no-use-before-define': portedControlFlow,
  'import/max-dependencies': 'The count says nothing about design.',
  'import/no-relative-parent-imports':
    "Published packages import by relative path, as effect's own packages do.",
  'eslint/max-classes-per-file': 'Services and tagged errors are classes, and share a module.',
  'typescript/prefer-readonly-parameter-types':
    "Effect's own types aren't deeply readonly, so every parameter that takes one fails.",
  'typescript/prefer-nullish-coalescing':
    'The ported projects treat `0` and an empty string as missing, and the output matches theirs.',
  'effecttsgo/strict-boolean-expressions':
    'The ported projects treat `0` and an empty string as missing, and the output matches theirs.',
  'typescript/strict-boolean-expressions':
    'The ported projects treat `0` and an empty string as missing, and the output matches theirs.',
  'unicorn/filename-case':
    "Public modules are PascalCase and internal ones camelCase, as in effect's packages.",
  'unicorn/no-useless-undefined': 'Effect APIs take `undefined` as the value of a void result.',
  'effecttsgo/prefer-effect-array': nativeCollections,
  'effecttsgo/prefer-effect-string': nativeCollections,
  'effecttsgo/prefer-effect-number': nativeCollections,
  'effecttsgo/prefer-effect-record': nativeCollections,
  'effecttsgo/prefer-schema-tagged-error':
    "Rendering errors stay in the process, so they don't need a schema.",
  'typescript/no-explicit-any':
    "Templates are generic over effect/ui's component types, which are invariant without `any`.",
  'typescript/ban-types': "`{}` is effect/ui's type for a component without props.",
  'typescript/no-generated-empty-object-type': 'Same as above.',
  'typescript/no-unsafe-type-assertion':
    "Builders narrow what effect/ui's nodes hold as `unknown`.",
  'unicorn/prefer-code-point': 'Font encodings and PDF strings work in UTF-16 units and bytes.',
  'unicorn/prefer-number-coercion':
    "Style values such as `12pt` are read up to their unit, which `Number` doesn't do.",
  'unicorn/consistent-function-scoping': 'A helper used by one function stays inside it.',
  'effecttsgo/missing-pipeable-signature':
    "Functions take effect/ui's argument order: the component, its props, then options.",
  'eslint/no-shadow': 'A local is often named after the function that makes it.',
  'oxc/no-accumulating-spread':
    'It takes cursors that a loop replaces, such as the area left on a page, for accumulators.',
  'unicorn/no-array-callback-reference':
    'It also reports Effect operators that take a function, such as `Effect.flatMap(deflate)`.',
  'oxc/no-map-spread': 'Nodes are copied, never changed in place.',
  'unicorn/no-object-as-default-parameter': 'The defaults are whole values, never merged.',
  'unicorn/prefer-type-error': 'Invalid styles and props fail with a plain `Error`.',
  'typescript/no-unnecessary-type-parameters': 'Builders infer the props they return.',
  'typescript/consistent-return': exhaustiveReturns,
  'eslint/array-callback-return': exhaustiveReturns,
  'effecttsgo/global-json': plainJson,
  'effecttsgo/global-json-in-effect': plainJson,
  'effecttsgo/yield-in-call-argument':
    'Covered by `broadside/no-inline-yield`, which checks every position.',
  'unicorn/no-negated-condition': 'Covered by `eslint/no-negated-condition`.',
  'effecttsgo/unstable-api-usage': 'Effect UI is an unstable module that the packages build on.',
  'effecttsgo/experimental-api-usage': 'Same as above, for the experimental modules among them.',
};

const reasonsForOffOutsideEffect = Object.fromEntries(
  Object.keys(effectNative.rules ?? {}).map((rule) => [
    rule,
    "The lint plugin and the release scripts don't run inside Effect.",
  ]),
);

const reasonsForOffInTests = {
  'effecttsgo/strict-effect-provide': 'Each render is an entry point with assets of its own.',
  'effecttsgo/node-builtin-import': 'Fixtures are read once, before any Effect runs.',
  'effecttsgo/global-date': 'Fixed dates keep the output the same on every run.',
  'effecttsgo/global-date-in-effect': 'Same as above.',
  'effecttsgo/async-function': 'Fixtures and streams are read through promises.',
  'oxc/no-async-await': 'Same as above.',
  'vitest/no-conditional-in-test': 'It takes a `??` in an expected value for a branch.',
};

const reasonsForOffInWorkerd = Object.fromEntries(
  [
    'effecttsgo/async-function',
    'oxc/no-async-await',
    'typescript/no-unsafe-argument',
    'typescript/no-unsafe-call',
  ].map((rule) => [rule, "It follows yoga-layout's own loader, which is untyped JavaScript."]),
);

const reasonsForOffInEntryPoints = {
  'broadside/no-re-exports': "An entry point only gathers a package's modules.",
};

function off(reasons: Record<string, string>) {
  return Object.fromEntries(Object.keys(reasons).map((rule) => [rule, 'off'] as const));
}

export const recommended: OxlintConfig = {
  extends: [effect, effectNative, effectStyle],
  plugins: ['eslint', 'typescript', 'unicorn', 'oxc', 'import', 'promise', 'node', 'vitest'],
  jsPlugins: [
    { name: 'broadside', specifier: '@broadside/oxlint-plugin' },
    { name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' },
  ],
  categories: {
    correctness: 'error',
    suspicious: 'error',
    perf: 'error',
    pedantic: 'error',
  },
  rules: {
    ...Object.fromEntries(Object.keys(plugin.rules).map((name) => [`broadside/${name}`, 'error'])),
    'eslint/curly': 'error',
    'eslint/no-duplicate-imports': 'error',
    'import/no-unassigned-import': 'error',
    'oxc/no-async-await': 'error',
    'unicorn/no-abusive-eslint-disable': 'error',
    'typescript/dot-notation': 'error',
    'typescript/array-type': ['error', { default: 'generic' }],
    'typescript/no-import-type-side-effects': 'error',
    'typescript/switch-exhaustiveness-check': [
      'error',
      { considerDefaultExhaustiveForUnions: true },
    ],
    'vitest/expect-expect': [
      'error',
      {
        additionalTestBlockFunctions: ['it.effect', 'it.live'],
        assertFunctionNames: ['assert*', 'dies', 'draws*', 'matchesFixture'],
      },
    ],
    'vite-plus/prefer-vite-plus-imports': 'error',
    ...off(reasonsForOff),
  },
  overrides: [
    {
      files: ['**/index.ts', 'packages/*/workerd/**'],
      rules: off(reasonsForOffInEntryPoints),
    },
    {
      files: ['packages/pdf/workerd/**'],
      rules: off(reasonsForOffInWorkerd),
    },
    {
      files: ['packages/*/test/**', 'examples/**', 'benchmarks/**'],
      rules: off(reasonsForOffInTests),
    },
    {
      files: ['tooling/**', 'scripts/**'],
      rules: off(reasonsForOffOutsideEffect),
    },
  ],
};
