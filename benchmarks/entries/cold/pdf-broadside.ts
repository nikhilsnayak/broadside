import { QuickStart } from '@broadside/examples-pdf/quick-start/broadside.ts';
import { PdfRender } from '@broadside/pdf';
import * as Effect from 'effect/Effect';

export function main() {
  return Effect.runPromise(PdfRender.render(QuickStart, {}));
}
