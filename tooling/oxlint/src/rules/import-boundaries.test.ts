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
    { filename: pdf, code: "import { layout } from './internal/layout.ts';" },
    { filename: pdfTest, code: "import { readFileSync } from 'node:fs';" },
  ],
  invalid: [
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
