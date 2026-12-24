import { Email, EmailHead, EmailRender } from '@broadside/email';
import * as Effect from 'effect/Effect';
import type { View } from 'effect/ui';

export type Template = (h: Email.H<never>) => View.Content<never>;

export function template(view: Template, head: () => ReadonlyArray<EmailHead.Entry> = () => []) {
  return Email.template({ name: 'Template' }).make({ head, view });
}

export function bodyOf(view: Template) {
  return EmailRender.render(template(view), {}).pipe(
    Effect.map((html) => html.slice(html.indexOf('<body'), html.indexOf('</html>'))),
  );
}
