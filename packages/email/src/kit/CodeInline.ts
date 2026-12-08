/**
 * Inline code.
 *
 * Ported from react-email's `CodeInline` component, MIT License, Copyright 2024 Plus Five Five, Inc.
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
 * import { Schema } from "effect"
 *
 * const Install = Email.component({
 *   name: "Install",
 *   model: Schema.Struct({}),
 *   message: Schema.Never
 * }).make({
 *   init: () => ({}),
 *   update: {},
 *   view: (h) =>
 *     Body(h).children(Text(h).children("Run ", CodeInline(h).children("pnpm install"), " first."))
 * })
 * ```
 *
 * @stability experimental
 * @category components
 * @since 0.1.0
 */
export const CodeInline = <Msg>(
  h: Pick<Email.Tags<Msg>, 'code'>,
): Email.Element<Msg, never, 'code'> => h.code;
