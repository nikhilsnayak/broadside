import { Invoice } from '@broadside/examples-pdf/invoice/broadside.ts';
import { Resume } from '@broadside/examples-pdf/resume/broadside.ts';
import { PdfRender } from '@broadside/pdf';
import * as Effect from 'effect/Effect';

export const documents = {
  invoice: () => Effect.runPromise(PdfRender.render(Invoice, {})),
  resume: () => Effect.runPromise(PdfRender.render(Resume, {})),
};
