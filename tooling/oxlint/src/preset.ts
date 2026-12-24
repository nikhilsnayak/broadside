import {
  effectNative,
  recommended as effect,
  style as effectStyle,
} from '@effect/tsgo/oxlint-presets';
import type { OxlintConfig } from 'vite-plus/lint';

import plugin from './index.ts';

const nativeCollections =
  'Rendering runs per node and per glyph, and each Effect module a package imports adds to its startup, so it uses native collections.';

const exhaustiveReturns =
  "Covered by TypeScript's `noImplicitReturns`, which knows exhaustive switches.";

const lengthIsNotDepth =
  'A list of cases, a table or a document of JSDoc is long without being hard to follow.';

const plainJson = 'Keys and reports are written from values the code made itself.';

const unstableEffect = "The packages build on Effect UI and Effect's other unstable modules.";

const fixedDates = 'Tests use fixed dates, and a benchmark records the day it ran.';

const promisedFixtures = 'Fixtures and streams are read through promises.';

const reasonsForOff = {
  'eslint/no-redeclare':
    'A schema and its type share a name, such as `const Todo` and `type Todo`.',
  'eslint/no-underscore-dangle': "`_tag` is Effect's discriminator.",
  'eslint/no-magic-numbers': 'PDF operators, font metrics and image formats are numbers.',
  'eslint/max-lines': lengthIsNotDepth,
  'eslint/max-lines-per-function': lengthIsNotDepth,
  'eslint/no-use-before-define':
    'Functions are hoisted, so a module can put what it does before the details it uses.',
  'import/max-dependencies': 'The count says nothing about design.',
  'import/no-relative-parent-imports':
    "Published packages import by relative path, as effect's own packages do.",
  'eslint/max-classes-per-file':
    'Services, tagged errors, element builders and PDF values are small classes that share a module.',
  'typescript/prefer-readonly-parameter-types':
    "Effect's own types aren't deeply readonly, so every parameter that takes one fails.",
  'typescript/prefer-nullish-coalescing':
    'The ported projects treat `0` and an empty string as missing, and the output matches theirs.',
  'effecttsgo/strict-boolean-expressions':
    'The ported projects treat `0` and an empty string as missing, and the output matches theirs.',
  'typescript/strict-boolean-expressions':
    'The ported projects treat `0` and an empty string as missing, and the output matches theirs.',
  'unicorn/filename-case':
    "Public modules are PascalCase and internal ones camelCase, as in effect's packages; font data is named after its font.",
  'unicorn/no-useless-undefined': 'Absence is written out, in returns and in required arguments.',
  'effecttsgo/prefer-effect-array': nativeCollections,
  'effecttsgo/prefer-effect-string': nativeCollections,
  'effecttsgo/prefer-effect-number': nativeCollections,
  'effecttsgo/prefer-effect-record': nativeCollections,
  'effecttsgo/prefer-schema-tagged-error':
    "Rendering errors stay in the process, so they don't need a schema.",
  'typescript/no-explicit-any':
    "Templates are generic over effect/ui's component types, which are invariant without `any`.",
  'typescript/ban-types': "`{}` is effect/ui's type for a component without props.",
  'typescript/no-generated-empty-object-type':
    '`Record<never, never>` says a host has no members and an element has no event handlers.',
  'typescript/no-unsafe-type-assertion':
    "Builders narrow what effect/ui's nodes hold as `unknown`, and branded, font and yoga values are asserted where they are made.",
  'unicorn/prefer-code-point': 'Font encodings and PDF strings work in UTF-16 units and bytes.',
  'unicorn/prefer-number-coercion':
    "Style values such as `12pt` are read up to their unit, which `Number` doesn't do.",
  'unicorn/consistent-function-scoping': 'A helper used by one function stays inside it.',
  'effecttsgo/missing-pipeable-signature':
    "Functions take effect/ui's argument order: the component, its props, then options.",
  'eslint/no-shadow': 'A parameter keeps its public name, such as `name` or `dir`.',
  'oxc/no-accumulating-spread':
    'It takes cursors that a loop replaces, such as the area left on a page, for accumulators.',
  'unicorn/no-array-callback-reference':
    'It also reports Effect operators that take a function, such as `Effect.flatMap(deflate)`.',
  'oxc/no-map-spread': 'Nodes are copied, never changed in place.',
  'unicorn/no-object-as-default-parameter': 'The defaults are whole values, never merged.',
  'unicorn/prefer-type-error': 'Invalid styles and props fail with a plain `Error`.',
  'typescript/no-unnecessary-type-parameters':
    'A caller names the props it reads, and type tests compare generic functions.',
  'typescript/consistent-return': exhaustiveReturns,
  'eslint/array-callback-return': exhaustiveReturns,
  'effecttsgo/global-json': plainJson,
  'effecttsgo/global-json-in-effect': plainJson,
  'effecttsgo/yield-in-call-argument':
    'Covered by `broadside/no-inline-yield`, which checks every position.',
  'unicorn/no-negated-condition': 'Covered by `eslint/no-negated-condition`.',
  'effecttsgo/unstable-api-usage': unstableEffect,
  'effecttsgo/experimental-api-usage': unstableEffect,
};

const reasonsForOffOutsideEffect = Object.fromEntries(
  Object.keys(effectNative.rules ?? {}).map((rule) => [
    rule,
    "The lint plugin and the release scripts don't run inside Effect.",
  ]),
);

const reasonsForOffInTests = {
  'effecttsgo/strict-effect-provide': 'Each render is an entry point with assets of its own.',
  'effecttsgo/node-builtin-import':
    'Tests and benchmarks run on Node and use its modules directly.',
  'effecttsgo/global-date': fixedDates,
  'effecttsgo/global-date-in-effect': fixedDates,
  'effecttsgo/async-function': promisedFixtures,
  'oxc/no-async-await': promisedFixtures,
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
    'eslint/max-depth': ['error', 4],
    'eslint/max-params': ['error', 3],
    'eslint/no-nested-ternary': 'error',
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
