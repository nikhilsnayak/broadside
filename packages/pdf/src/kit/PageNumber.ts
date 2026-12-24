/**
 * A page number, repeated on every page.
 *
 * @stability experimental
 * @since 0.1.0
 */
import type * as Pdf from '../Pdf.ts';

/**
 * The numbers a page number is written from, once every page exists.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export type FinalPageNumbers = Extract<Pdf.PageNumbers, { readonly _tag: 'Final' }>;

/**
 * Props of `PageNumber`: how the numbers are written, `pageNumber /
 * totalPages` by default.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export interface PageNumberProps {
  readonly format?: ((page: FinalPageNumbers) => string) | undefined;
}

function fraction(page: FinalPageNumbers) {
  return `${page.pageNumber} / ${page.totalPages}`;
}

/**
 * A `fixed` `h.text` that writes each page's number, `1 / 3` by default.
 * Chain styles and props on it, as on `h.text`.
 *
 * **Details**
 *
 * It's empty while content is split into pages and written once the total
 * is known, so it can't change where pages break.
 *
 * **Example** (A footer)
 *
 * ```ts
 * import { Pdf } from "@broadside/pdf"
 * import { PageNumber } from "@broadside/pdf/kit"
 *
 * const footer = <Msg>(h: Pdf.H<Msg>) =>
 *   PageNumber(h, {
 *     props: { format: (page) => `Page ${page.pageNumber} of ${page.totalPages}` }
 *   })
 *     .style({ position: "absolute", bottom: 24, right: 40, fontSize: 9 })
 * ```
 *
 * @stability experimental
 * @category components
 * @since 0.1.0
 */
export function PageNumber<Msg>(
  h: Pick<Pdf.Tags<Msg>, 'text'>,
  options: { readonly props?: PageNumberProps | undefined } = {},
): Pdf.TextElement<Msg> {
  const format = options.props?.format ?? fraction;
  return h.text.props({
    fixed: true,
    render: (page) => (page._tag === 'Final' ? format(page) : ''),
  });
}
