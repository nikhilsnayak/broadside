/**
 * A horizontal rule: a thin grey line across the content.
 *
 * Ported from react-email's `Hr` component, MIT License, Copyright 2024 Plus Five Five, Inc.
 *
 * @stability experimental
 * @since 0.1.0
 */
import * as View from 'effect/ui/View';

import type * as Email from '../Email.ts';

/**
 * A horizontal rule: an `<hr>` drawn as a 1px `#eaeaea` top border across
 * the full width. Chain styles and attributes on it, as on `h.hr`.
 *
 * **Details**
 *
 * The style starts from `width: 100%`, `border: none`,
 * `borderColor: transparent` and `borderTop: 1px solid #eaeaea`, set when
 * it's called, so the caller's `style` merges into it: a property set again
 * keeps its place, a new one is added after, and `undefined`, `null`,
 * `false` or `""` removes it. The style is written after the other
 * attributes.
 *
 * **Gotchas**
 *
 * `attr("style", ...)` replaces the whole style, the defaults included.
 *
 * **Example** (A red divider)
 *
 * ```ts
 * import { Email } from "@broadside/email"
 * import { Body, Hr } from "@broadside/email/kit"
 * import { Schema } from "effect"
 *
 * const Divided = Email.component({
 *   name: "Divided",
 *   model: Schema.Struct({}),
 *   message: Schema.Never
 * }).make({
 *   init: () => ({}),
 *   update: {},
 *   view: (h) =>
 *     Body(h).children(h.p("Above"), Hr(h).style({ borderTop: "2px solid red" }), h.p("Below"))
 * })
 * ```
 *
 * @stability experimental
 * @category components
 * @since 0.1.0
 */
export const Hr = <Msg>(h: Pick<Email.Tags<Msg>, 'hr'>): Email.VoidElement<Msg, never, 'hr'> =>
  h.hr
    .style({
      width: '100%',
      border: 'none',
      borderColor: 'transparent',
      borderTop: '1px solid #eaeaea',
    })
    .forward((node) => {
      const { style, ...attrs } = node.elementAttrs;
      return style === undefined
        ? node
        : View.withFields(node, { elementAttrs: { ...attrs, style } });
    });
