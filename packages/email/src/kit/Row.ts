/**
 * A row of `Column`s: a full-width presentation table with one row.
 *
 * Ported from react-email's `Row` component, MIT License, Copyright 2024 Plus Five Five, Inc.
 *
 * @stability experimental
 * @since 0.1.0
 */
import * as View from 'effect/ui/View';

import type * as Email from '../Email.ts';

/**
 * A row of columns: a centred, full-width presentation table whose one row
 * holds the children, which are `Column`s. Chain styles, attributes and
 * children on it, as on `h.table`.
 *
 * **Details**
 *
 * The table's attributes default to `align="center"`, `width="100%"`,
 * `border="0"`, `cellPadding="0"`, `cellSpacing="0"` and
 * `role="presentation"`, and the caller's override them. The table takes the
 * whole style.
 *
 * **Example** (Two columns in a footer)
 *
 * ```ts
 * import { Email } from "@broadside/email"
 * import { Body, Column, Row, Section } from "@broadside/email/kit"
 * import { Schema } from "effect"
 *
 * const Footer = Email.component({
 *   name: "Footer",
 *   model: Schema.Struct({}),
 *   message: Schema.Never
 * }).make({
 *   init: () => ({}),
 *   update: {},
 *   view: (h) =>
 *     Body(h).children(
 *       Section(h).style({ padding: 20 }).children(
 *         Row(h).children(
 *           Column(h).style({ width: "50%" }).children("Unsubscribe"),
 *           Column(h).children("Preferences")
 *         )
 *       )
 *     )
 * })
 * ```
 *
 * @stability experimental
 * @category components
 * @since 0.1.0
 */
export const Row = <Msg>(
  h: Pick<Email.Tags<Msg>, 'table' | 'tbody' | 'tr'>,
): Email.Element<Msg, never, 'table'> =>
  h.table.forward((node) => {
    const { style, ...attrs } = node.elementAttrs;
    return h.table
      .attrs({
        align: 'center',
        width: '100%',
        border: '0',
        cellPadding: '0',
        cellSpacing: '0',
        role: 'presentation',
        ...attrs,
        style,
      })
      .children(
        h.tbody
          .style({ width: '100%' })
          .children(h.tr.style({ width: '100%' }).children(...View.build(node, []).children)),
      );
  });
