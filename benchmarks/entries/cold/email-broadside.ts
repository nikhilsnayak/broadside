import { EmailRender } from '@broadside/email';
import { props } from '@broadside/examples-email/props.ts';
import { Receipt } from '@broadside/examples-email/receipt/broadside.ts';
import * as Effect from 'effect/Effect';

export function main() {
  return Effect.runPromise(EmailRender.render(Receipt, props.receipt));
}
