/**
 * A table from columns and rows, its header repeated on every page.
 *
 * @stability experimental
 * @since 0.1.0
 */
import type * as View from 'effect/ui/View';

import type * as Pdf from '../Pdf.ts';

/**
 * A column's width: a fixed `width`, or a `flex` share of the width left,
 * `1` by default.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export type ColumnWidth =
  | { readonly width: Pdf.Length; readonly flex?: undefined }
  | { readonly flex?: number | undefined; readonly width?: undefined };

/**
 * A column: its width, its header and how its cells are aligned.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export type Column = ColumnWidth & {
  readonly header?: string | undefined;
  readonly align?: 'left' | 'center' | 'right' | undefined;
};

/**
 * The columns of a `Table`, at least one.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export type Columns = readonly [Column, ...Array<Column>];

/**
 * A cell of a `Table`: a string, or any child of a `view`.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export type TableCell<Msg, R = never> = string | Pdf.NoTextInput<Msg, R>;

/**
 * A row of a `Table`: one cell per column.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export type TableRow<Cols extends Columns, Msg, R = never> = {
  readonly [K in keyof Cols]: TableCell<Msg, R>;
};

/**
 * Props of `Table`. `cellStyle` styles the header's cells too.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export interface TableProps<Cols extends Columns, Rows> {
  readonly columns: Cols;
  readonly rows: Rows;
  readonly headerStyle?: Pdf.Style | undefined;
  readonly rowStyle?: Pdf.Style | ((index: number) => Pdf.Style) | undefined;
  readonly cellStyle?: Pdf.Style | undefined;
}

const contentAlignment = {
  left: {},
  center: { alignItems: 'center' },
  right: { alignItems: 'flex-end' },
} as const;

function columnStyle({ width, flex, align }: Column): Pdf.Style {
  return {
    ...(width === undefined ? { flex: flex ?? 1 } : { width }),
    ...(align === undefined ? {} : { textAlign: align }),
  };
}

/**
 * A table: a `view` of rows, each a row of cells sized and aligned by its
 * column. Chain styles and props on it, as on `h.view`.
 *
 * **Details**
 *
 * When a column has a `header`, the header row is `fixed`, so a table split
 * across pages repeats it at the top of each piece. Each row is kept whole
 * (`wrap: false`) and moves to the next page when it doesn't fit.
 *
 * A cell is a string, written as a `text` aligned as its column, or any view.
 * Each row has one cell per column, `""` for an empty one. `rowStyle` may be
 * a function of the row's index, for stripes. The table sets layout only, so
 * borders, fonts and colors come from the styles given.
 *
 * **Gotchas**
 *
 * - The header can be left alone at the bottom of a page. `minPresenceAhead`
 *   on the element before the table moves both to the next page.
 * - A row taller than a page loses what doesn't fit, with a warning.
 *
 * **Example** (Invoice lines)
 *
 * ```ts
 * import { Pdf } from "@broadside/pdf"
 * import { Table } from "@broadside/pdf/kit"
 *
 * const lines = <Msg>(h: Pdf.H<Msg>) =>
 *   Table(h, {
 *     props: {
 *       columns: [
 *         { header: "Description" },
 *         { header: "Qty", width: 40, align: "right" },
 *         { header: "Amount", width: 80, align: "right" }
 *       ],
 *       rows: [["Design", "2", "$1,200.00"], ["Hosting", "1", "$40.00"]],
 *       headerStyle: { borderBottom: "1 solid #333", fontFamily: "Helvetica-Bold" },
 *       rowStyle: (index) => (index % 2 === 0 ? {} : { backgroundColor: "#f4f4f4" })
 *     }
 *   }).style({ fontSize: 10 })
 * ```
 *
 * @stability experimental
 * @category components
 * @since 0.1.0
 */
export function Table<
  Msg,
  const Cols extends Columns,
  const Rows extends ReadonlyArray<TableRow<NoInfer<Cols>, Msg, unknown>>,
>(
  h: Pick<Pdf.Tags<Msg>, 'view' | 'text'>,
  options: { readonly props: TableProps<Cols, Rows> },
): Pdf.Element<Msg, View.Requirements<Rows[number][number]>, 'view'> {
  const { columns, rows, headerStyle, rowStyle, cellStyle } = options.props;
  const cell = (column: Column, content: TableCell<Msg, unknown>) =>
    typeof content === 'string'
      ? h.view.style({ ...columnStyle(column), ...cellStyle }).children(h.text(content))
      : h.view
          .style({
            ...columnStyle(column),
            ...contentAlignment[column.align ?? 'left'],
            ...cellStyle,
          })
          .children(content);
  const header = columns.some((column) => column.header !== undefined)
    ? h.view
        .props({ fixed: true })
        .style({ flexDirection: 'row', ...headerStyle })
        .children(...columns.map((column) => cell(column, column.header ?? '')))
    : undefined;
  return h.view.children(
    header,
    ...rows.map((row, index) =>
      h.view
        .props({ wrap: false })
        .style({
          flexDirection: 'row',
          ...(typeof rowStyle === 'function' ? rowStyle(index) : rowStyle),
        })
        .children(...columns.map((column, at) => cell(column, row[at] ?? ''))),
    ),
  ) as Pdf.Element<Msg, View.Requirements<Rows[number][number]>, 'view'>;
}
