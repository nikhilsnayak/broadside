/**
 * A centred column for the email's content, 37.5em wide at most.
 *
 * Ported from react-email's `Container` component, MIT License, Copyright 2024 Plus Five Five, Inc.
 *
 * @stability experimental
 * @since 0.1.0
 */
import * as View from 'effect/ui/View';

import type * as Email from '../Email.ts';
import { join, parse } from '../internal/style.ts';

/**
 * Props for `Container`.
 *
 * **Details**
 *
 * - `tdClassName`: the `class` of the cell that holds the children.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export interface ContainerProps {
  readonly tdClassName?: string | undefined;
}

/**
 * A centred column for the email's content: a presentation table, 37.5em wide
 * at most. Chain styles, attributes and children on it, as on `h.table`.
 *
 * **Details**
 *
 * The table takes the style, which starts from `maxWidth: 37.5em`, set when
 * it's called, so the caller's `style` can override or remove it. The padding
 * properties go to the cell that holds the children instead, where Outlook
 * keeps them. The table's other attributes come after `align="center"` and
 * `width="100%"`, which they can override.
 *
 * **Gotchas**
 *
 * `attr("style", ...)` replaces the whole style, the default included.
 *
 * **Example** (A 600px column)
 *
 * ```ts
 * import { Email } from "@broadside/email"
 * import { Body, Container } from "@broadside/email/kit"
 * import { Schema } from "effect"
 *
 * const Welcome = Email.component({
 *   name: "Welcome",
 *   model: Schema.Struct({}),
 *   message: Schema.Never
 * }).make({
 *   init: () => ({}),
 *   update: {},
 *   view: (h) =>
 *     Body(h).children(
 *       Container(h).style({ maxWidth: 600, padding: 20 }).children(h.p("Hi"))
 *     )
 * })
 * ```
 *
 * @stability experimental
 * @category components
 * @since 0.1.0
 */
export const Container = <Msg>(
  h: Pick<Email.Tags<Msg>, 'table' | 'tbody' | 'tr' | 'td'>,
  options: { readonly props?: ContainerProps | undefined } = {},
): Email.Element<Msg, never, 'table'> =>
  h.table.style({ maxWidth: '37.5em' }).forward((node) => {
    const { style, ...attrs } = node.elementAttrs;
    const table = new Map<string, string>();
    const cell = new Map<string, string>();
    for (const [property, declaration] of parse(style)) {
      (property.startsWith('padding') ? cell : table).set(property, declaration);
    }
    return h.table
      .attrs({
        align: 'center',
        width: '100%',
        ...attrs,
        border: '0',
        cellPadding: '0',
        cellSpacing: '0',
        role: 'presentation',
        style: join(table),
      })
      .children(
        h.tbody(
          h.tr
            .style({ width: '100%' })
            .children(
              h.td
                .attrs({ class: options.props?.tdClassName, style: join(cell) })
                .children(...View.build(node, []).children),
            ),
        ),
      );
  });
