/**
 * A full-width block of the email: a presentation table with one cell.
 *
 * Ported from react-email's `Section` component, MIT License, Copyright 2024 Plus Five Five, Inc.
 *
 * @stability experimental
 * @since 0.1.0
 */
import * as View from 'effect/ui/View';

import type * as Email from '../Email.ts';
import { join, parse } from '../internal/style.ts';

/**
 * Props for `Section`.
 *
 * **Details**
 *
 * - `tdClassName`: the `class` of the cell that holds the children.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export interface SectionProps {
  readonly tdClassName?: string | undefined;
}

/**
 * A full-width block of the email: a centred presentation table with one
 * cell. Chain styles, attributes and children on it, as on `h.table`.
 *
 * **Details**
 *
 * The table's attributes default to `align="center"`, `width="100%"`,
 * `border="0"`, `cellPadding="0"`, `cellSpacing="0"` and
 * `role="presentation"`, and the caller's override them. The table takes the
 * style, except the padding properties, which go to the cell that holds the
 * children, where Outlook keeps them.
 *
 * **Example** (A padded footer with two columns)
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
export const Section = <Msg>(
  h: Pick<Email.Tags<Msg>, 'table' | 'tbody' | 'tr' | 'td'>,
  options: { readonly props?: SectionProps | undefined } = {},
): Email.Element<Msg, never, 'table'> =>
  h.table.forward((node) => {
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
        border: '0',
        cellPadding: '0',
        cellSpacing: '0',
        role: 'presentation',
        ...attrs,
        style: join(table),
      })
      .children(
        h.tbody(
          h.tr(
            h.td
              .attrs({ class: options.props?.tdClassName, style: join(cell) })
              .children(...View.build(node, []).children),
          ),
        ),
      );
  });
