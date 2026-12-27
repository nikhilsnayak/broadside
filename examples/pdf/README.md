# PDF examples

PDF documents written with `@broadside/pdf`, each beside its twin written with react-pdf. Both
render the same bytes, and `parity.test.ts` checks it, except for `invoice`, `resume`, `page-wrap` and
`watermark`: [Examples](../../docs/engineering/examples.md) says why.

All but `invoice`, `fonts` and the kit's `table`, `list` and `watermark` are ports of react-pdf's own examples, with standard fonts in place of custom
ones and generated images in [`shared/images`](shared/images).

| Example                                    | What it shows                                                    |
| ------------------------------------------ | ---------------------------------------------------------------- |
| [`quick-start`](quick-start)               | A page with a flex header, a ruled title and paragraphs          |
| [`invoice`](invoice)                       | A two-page table with a repeated header, totals and page numbers |
| [`resume`](resume)                         | A résumé in portrait, landscape and narrow page layouts          |
| [`page-wrap`](page-wrap)                   | Chapters across pages, with breaks, a running header and numbers |
| [`min-presence-ahead`](min-presence-ahead) | Blocks moved to the next page unless enough space follows them   |
| [`multiline-text`](multiline-text)         | Long text wrapping across lines, with bold and italic runs       |
| [`ellipsis`](ellipsis)                     | Text cut to a number of lines with an ellipsis                   |
| [`soft-hyphens`](soft-hyphens)             | Soft hyphens breaking words at several column widths             |
| [`fonts`](fonts)                           | Font files: Polish, Hindi and a fallback for `₹`                 |
| [`knobs`](knobs)                           | Sliders drawn with absolute positioning and percentages          |
| [`transform-origin`](transform-origin)     | Boxes with each `transformOrigin`, drawn with `debug`            |
| [`link`](link)                             | Links on text, nested text and views, with hit slop              |
| [`go-to`](go-to)                           | An internal link to a named destination                          |
| [`object-fit`](object-fit)                 | One image placed with `contain`, `cover` and `none`              |
| [`image-background`](image-background)     | Views with an image behind their children                        |
| [`jpg-orientation`](jpg-orientation)       | JPEGs with each EXIF orientation, drawn upright                  |
| [`duplicated-images`](duplicated-images)   | One image drawn several times and embedded once                  |
| [`table`](table)                           | Kit `Table`: a header repeated on each page, stripes and badges  |
| [`list`](list)                             | Kit `List`: bullets, numbers and a nested lettered list          |
| [`watermark`](watermark)                   | Kit `Watermark`: a rotated draft mark behind every page          |

## Running

From the repository root, after `pnpm install`:

```sh
pnpm --filter @broadside/examples-pdf render
pnpm --filter @broadside/examples-pdf test
```

`render` writes each example to `out/` as a PDF. `test` renders each with both libraries and
compares them.
