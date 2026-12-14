/**
 * A link that opens in a new tab, in blue without an underline.
 *
 * Ported from react-email's `Link` component, MIT License, Copyright 2024 Plus Five Five, Inc.
 *
 * @stability experimental
 * @since 0.1.0
 */
import * as View from 'effect/ui/View';

import type * as Email from '../Email.ts';

/**
 * A link: an `<a>` in `#067df7` without an underline, that opens in a new
 * tab. Chain `href`, styles, attributes and children on it, as on `h.a`.
 *
 * **Details**
 *
 * The style starts from `color: #067df7` and `textDecorationLine: none`, set
 * when it's called, so the caller's `style` merges into it: a property set
 * again keeps its place, a new one is added after, and `undefined`, `null`,
 * `false` or `""` removes it. `target` is `"_blank"` unless set with `attr`.
 * The style and then `target` are written after the other attributes.
 *
 * **Gotchas**
 *
 * `attr("style", ...)` replaces the whole style, the defaults included.
 *
 * **Example** (A link to the docs)
 *
 * ```ts
 * import { Email } from "@broadside/email"
 * import { Body, Link } from "@broadside/email/kit"
 * import { Schema } from "effect"
 *
 * const Docs = Email.component({
 *   name: "Docs",
 *   model: Schema.Struct({}),
 *   message: Schema.Never
 * }).make({
 *   init: () => ({}),
 *   update: {},
 *   view: (h) =>
 *     Body(h).children(Link(h).attr("href", "https://example.com/docs").children("Read the docs"))
 * })
 * ```
 *
 * @stability experimental
 * @category components
 * @since 0.1.0
 */
export const Link = <Msg>(h: Pick<Email.Tags<Msg>, 'a'>): Email.Element<Msg, never, 'a'> =>
  h.a.style({ color: '#067df7', textDecorationLine: 'none' }).forward((node) => {
    const { style, target, ...attrs } = node.elementAttrs;
    return View.withFields(node, {
      elementAttrs: {
        ...attrs,
        ...(style === undefined ? {} : { style }),
        target: target ?? '_blank',
      },
    });
  });
