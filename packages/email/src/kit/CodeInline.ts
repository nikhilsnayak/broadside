/**
 * Inline code.
 *
 * Ported from, with licenses in THIRD_PARTY_NOTICES.md:
 * - react-email: packages/react-email/src/components/code-inline/code-inline.tsx
 *
 * @stability experimental
 * @since 0.1.0
 */
import type * as Email from '../Email.ts';

/**
 * Inline code: a `<code>`. Chain styles, attributes and children on it, as
 * on `h.code`.
 *
 * **Example** (A command in a sentence)
 *
 * ```ts
 * import { Email } from "@broadside/email"
 * import { Body, CodeInline, Text } from "@broadside/email/kit"
 *
 * const Install = Email.template({ name: "Install" }).make({
 *   view: (h) =>
 *     Body(h).children(Text(h).children("Run ", CodeInline(h).children("pnpm install"), " first."))
 * })
 * ```
 *
 * @stability experimental
 * @category components
 * @since 0.1.0
 */
export function CodeInline<Msg>(
  h: Pick<Email.Tags<Msg>, 'code'>,
): Email.Element<Msg, never, 'code'> {
  return h.code;
}
