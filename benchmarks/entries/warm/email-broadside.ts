import { EmailRender } from '@broadside/email';
import { Digest } from '@broadside/examples-email/digest/broadside.ts';
import { props } from '@broadside/examples-email/props.ts';
import { Receipt } from '@broadside/examples-email/receipt/broadside.ts';
import * as Effect from 'effect/Effect';

export const documents = {
  receipt: () => Effect.runPromise(EmailRender.render(Receipt, props.receipt)),
  digest: () => Effect.runPromise(EmailRender.render(Digest, props.digest)),
};
