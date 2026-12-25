import { join } from 'node:path';

import { tester } from '#lib/tester.ts';

import { importBoundaries, workspaceRoot } from './import-boundaries.ts';

const pdf = join(workspaceRoot, 'packages/pdf/src/Pdf.ts');
const pdfTest = join(workspaceRoot, 'packages/pdf/test/Pdf.test.ts');

const vendorMessage = '`vendor/` is reference material. Never import from it.';
const platformMessage =
  'Packages use web-standard APIs. Reach a platform through an Effect service.';

tester.run('import-boundaries', importBoundaries, {
  valid: [
    { filename: pdf, code: "import * as Effect from 'effect/Effect';" },
    { filename: pdf, code: "import type { View } from 'effect/ui';" },
    { filename: pdf, code: "import { type View } from 'effect/ui';" },
    { filename: pdf, code: "import type * as Http from 'effect/http';" },
    { filename: pdf, code: "export type { View } from 'effect/ui';" },
    { filename: pdf, code: "export { type View } from 'effect/ui';" },
    { filename: pdf, code: "export type * from 'effect/ui';" },
    { filename: pdf, code: "import('effect/http/HttpClient');" },
    { filename: pdf, code: "import * as runtime from 'effect/schema/SchemaCompiler/runtime';" },
    { filename: pdf, code: "import { layout } from './internal/layout.ts';" },
    { filename: pdfTest, code: "import { it } from '@effect/vitest';" },
    {
      filename: pdfTest,
      code: "import * as NodeRuntime from '@effect/platform-node/NodeRuntime';",
    },
    { filename: pdfTest, code: "import { readFileSync } from 'node:fs';" },
  ],
  invalid: [
    ...[
      "import { HttpClient } from 'effect/http';",
      "import { MarkdownParser } from 'effect/ui/html';",
      "import { HttpApi } from 'effect/http-api';",
      "import { NodeRuntime } from '@effect/platform-node';",
      "import('effect');",
      "export * from 'effect/ui';",
      "export { Effect } from 'effect';",
      "export { type View, Component } from 'effect/ui';",
    ].map((code) => ({ filename: pdf, code, errors: [{ messageId: 'barrel' }] })),
    {
      filename: pdf,
      code: "import { Effect } from 'effect';",
      errors: [{ messageId: 'barrel' }],
    },
    {
      filename: pdfTest,
      code: "import { type View, Component } from 'effect/ui';",
      errors: [{ messageId: 'barrel' }],
    },
    {
      filename: pdf,
      code: "import { readFileSync } from 'node:fs';",
      errors: [{ message: platformMessage }],
    },
    {
      filename: pdf,
      code: "import('../../../vendor/pdfkit/lib/document.js');",
      errors: [{ message: vendorMessage }],
    },
    {
      filename: pdfTest,
      code: "export * from '../../../vendor/pdfkit/lib/document.js';",
      errors: [{ message: vendorMessage }],
    },
  ],
});
