/**
 * A full-width block of the email: a presentation table with one cell.
 *
 * Ported from, with licenses in THIRD_PARTY_NOTICES.md:
 * - react-email: packages/react-email/src/components/section/section.tsx
 *
 * @stability experimental
 * @since 0.1.0
 */
import * as View from 'effect/ui/View';

import type * as Email from '../Email.ts';
import { splitPadding } from '../internal/declarations.ts';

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
 *
 * const Footer = Email.template({ name: "Footer" }).make({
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
export function Section<Msg>(
  h: Pick<Email.Tags<Msg>, 'table' | 'tbody' | 'tr' | 'td'>,
  options: { readonly props?: SectionProps | undefined } = {},
): Email.Element<Msg, never, 'table'> {
  return h.table.forward((node) => {
    const { style, ...attrs } = node.elementAttrs;
    const { cellStyle, tableStyle } = splitPadding(style);
    return h.table
      .attrs({
        align: 'center',
        width: '100%',
        border: '0',
        cellPadding: '0',
        cellSpacing: '0',
        role: 'presentation',
        ...attrs,
        style: tableStyle,
      })
      .children(
        h.tbody(
          h.tr(
            h.td
              .attrs({ class: options.props?.tdClassName, style: cellStyle })
              .children(...View.build(node, []).children),
          ),
        ),
      );
  });
}
