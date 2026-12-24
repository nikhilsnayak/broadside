import { definePlugin } from 'vite-plus/lint/plugins';

import { importBoundaries } from './rules/import-boundaries.ts';
import { nameKeysAfterTheClass } from './rules/name-keys-after-the-class.ts';
import { nameLayersWithLayerSuffix } from './rules/name-layers-with-layer-suffix.ts';
import { nameSchemaLiteralsInPascalCase } from './rules/name-schema-literals-in-pascal-case.ts';
import { nameTestHarnessesByKind } from './rules/name-test-harnesses-by-kind.ts';
import { noDataFirstCalls } from './rules/no-data-first-calls.ts';
import { noInlineYield } from './rules/no-inline-yield.ts';
import { noNestedFunctionDeclaration } from './rules/no-nested-function-declaration.ts';
import { noPipeImport } from './rules/no-pipe-import.ts';
import { noReExports } from './rules/no-re-exports.ts';
import { noRenamedEffectImports } from './rules/no-renamed-effect-imports.ts';
import { noTopLevelArrowFunction } from './rules/no-top-level-arrow-function.ts';
import { noUnexplainedDisables } from './rules/no-unexplained-disables.ts';
import { preferAndForOptionalChildren } from './rules/prefer-and-for-optional-children.ts';
import { preferGenForSequences } from './rules/prefer-gen-for-sequences.ts';
import { preferNamedCombinators } from './rules/prefer-named-combinators.ts';
import { preferNullModel } from './rules/prefer-null-model.ts';
import { separateUpdateHandlers } from './rules/separate-update-handlers.ts';
import { separateYieldsFromTheReturn } from './rules/separate-yields-from-the-return.ts';

export default definePlugin({
  meta: { name: 'broadside' },
  rules: {
    'import-boundaries': importBoundaries,
    'name-keys-after-the-class': nameKeysAfterTheClass,
    'name-layers-with-layer-suffix': nameLayersWithLayerSuffix,
    'name-schema-literals-in-pascal-case': nameSchemaLiteralsInPascalCase,
    'name-test-harnesses-by-kind': nameTestHarnessesByKind,
    'no-data-first-calls': noDataFirstCalls,
    'no-inline-yield': noInlineYield,
    'no-nested-function-declaration': noNestedFunctionDeclaration,
    'no-pipe-import': noPipeImport,
    'no-re-exports': noReExports,
    'no-renamed-effect-imports': noRenamedEffectImports,
    'no-top-level-arrow-function': noTopLevelArrowFunction,
    'no-unexplained-disables': noUnexplainedDisables,
    'prefer-and-for-optional-children': preferAndForOptionalChildren,
    'prefer-gen-for-sequences': preferGenForSequences,
    'prefer-named-combinators': preferNamedCombinators,
    'prefer-null-model': preferNullModel,
    'separate-update-handlers': separateUpdateHandlers,
    'separate-yields-from-the-return': separateYieldsFromTheReturn,
  },
});
