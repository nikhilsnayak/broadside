/**
 * A bulleted or numbered list with a hanging indent.
 *
 * @stability experimental
 * @since 0.1.0
 */
import type * as View from 'effect/ui/View';

import type * as Pdf from '../Pdf.ts';

/**
 * An item of a `List`: a string, or any child of a `view`.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export type ListItem<Msg, R = never> = string | Pdf.NoTextInput<Msg, R>;

/**
 * Props of `List`: its items, and each item's marker, a bullet by
 * default.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export interface ListProps<Item> {
  readonly items: ReadonlyArray<Item>;
  readonly marker?: string | ((index: number) => string) | undefined;
  readonly markerWidth?: Pdf.Length | undefined;
}

/**
 * A list: a `view` of items, each its marker in a column `markerWidth` wide,
 * 14 points by default, beside its content, so wrapped lines align with the
 * text rather than the marker. Chain styles and props on it, as on `h.view`.
 *
 * **Details**
 *
 * `marker` is a string for every item, `•` by default, or a function of
 * the item's index from 0, for numbers or letters. An item is a string,
 * written as a `text`, or any view, such as another `List`, which is then
 * indented under its parent's text. An item that is `false`, `null` or
 * `undefined` is skipped, and the index doesn't count it.
 *
 * **Gotchas**
 *
 * - `markerWidth` must fit the widest marker, or the marker runs into the
 *   text: numbers past 9 need more than the default.
 * - A string item is kept whole, on one page with its marker, so one longer
 *   than a page loses what doesn't fit: pass it as an `h.text` instead.
 * - Any other item can split, which can leave its marker alone at the bottom
 *   of a page: set `wrap: false` on the list to keep all of it together.
 *
 * **Example** (Steps)
 *
 * ```ts
 * import { Pdf } from "@broadside/pdf"
 * import { List } from "@broadside/pdf/kit"
 *
 * const steps = <Msg>(h: Pdf.H<Msg>) =>
 *   List(h, {
 *     props: {
 *       marker: (index) => `${index + 1}.`,
 *       markerWidth: 20,
 *       items: ["Sign the contract", "Pay the deposit", "Book the kickoff"]
 *     }
 *   }).style({ fontSize: 11 })
 * ```
 *
 * @stability experimental
 * @category components
 * @since 0.1.0
 */
export function List<Msg, const Item extends ListItem<Msg, unknown>>(
  h: Pick<Pdf.Tags<Msg>, 'view' | 'text'>,
  options: { readonly props: ListProps<Item> },
): Pdf.Element<Msg, View.Requirements<Item>, 'view'> {
  const { items, marker = '•', markerWidth = 14 } = options.props;
  return h.view.children(
    ...items
      .filter((item) => item !== false && item !== null && item !== undefined)
      .map((item, index) =>
        h.view
          .props({ wrap: typeof item !== 'string' })
          .style({ flexDirection: 'row' })
          .children(
            h.text
              .style({ width: markerWidth })
              .children(typeof marker === 'string' ? marker : marker(index)),
            typeof item === 'string'
              ? h.text.style({ flex: 1 }).children(item)
              : h.view.style({ flex: 1 }).children(item),
          ),
      ),
  ) as Pdf.Element<Msg, View.Requirements<Item>, 'view'>;
}
