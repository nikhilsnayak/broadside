# PDF layout

Owns how a document is laid out: styles, units, flexbox, floats, fonts, text and page breaking.

The references are react-pdf's `layout`, `stylesheet`, `textkit`, `font` and `hyphenate` packages
(`vendor/react-pdf/packages/`) and pdfkit's fonts (`vendor/pdfkit/lib/font`).

- Layout ports react-pdf's layout steps in their order, leaving out SVG, page templates and the
  experimental pagination engine. A page is laid out first as tall as its content, then split,
  and each page it makes is laid out again at its size's height. A relayout keeps each text's
  lines while they suit its width, and each box's percentage radii. Radii are limited to half the box after floats, as react-pdf limits them when
  drawing.
- After the first layout, a page whose elements stack plainly in columns lays out only the content the
  next page needs, so a long document takes time in proportion to its pages. Anything that lets later
  content move earlier content, such as a percentage height, `minHeight` or `flexBasis`, lays
  out all that remains, as react-pdf does. So does a page number whose height changes, and, beside a
  page number, a page whose split could change with a rounding error.
- Each step is a function from one immutable tree to the next. Yoga's nodes live only while a page
  is measured, and are freed after it.
- Flexbox is computed by `yoga-layout`, the engine react-pdf uses, loaded through its asynchronous
  WebAssembly entry so it works in browsers. That entry compiles WebAssembly from bytes, which
  Cloudflare Workers forbid, so the package's `#yoga` import gives Workers `workerd/yoga.js` instead:
  the same loader and engine, with the WebAssembly as a file. `workerd/yoga` is a copy of
  yoga-layout's files: run `pnpm yoga:sync` after updating `yoga-layout`, or CI fails. The
  dependency is pinned to an exact version, so users get the same engine on every platform.
  [Conventions](../engineering/conventions.md) says why `yoga-layout` is a dependency.
- Styles and units follow react-pdf's stylesheet: `pt` by default, and `in`, `mm`, `cm`, `px`, `vh`,
  `vw` and `rem`. Media queries in styles are left out until someone needs them.
- Colors are parsed once, while styles resolve, into channels and an opacity, as react-pdf's
  stylesheet and renderer parse them between them with `color-string`. That package and its
  named colors are ported rather than depended on.
- After layout, percentage radii resolve against the box's shorter side and transform origins
  against its size, and children inherit react-pdf's inheritable styles and `hyphens`: `color`, the
  font, `letterSpacing`, `lineHeight`, `opacity`, `textAlign`, `textDecoration` and `textTransform`, and,
  within text, `backgroundColor`. Nested decorations combine, as in react-pdf. A border width is set
  on the yoga node, so it takes room; a percentage border width is a defect.
- A text that sets a decoration line it also inherits keeps it, such as an underlined text inside a
  link; react-pdf draws neither line.
- Floats are placed as react-pdf places them, but inside their parent's padding, where react-pdf draws
  them over it. A float takes no room: floats on one side cover each other, and a parent doesn't grow
  to hold one. A text among its siblings after it flows around it, on either side, and what comes after
  that text is moved down as the text grows. The page is laid out again until the texts beside floats keep
  their heights; a text that would switch between two heights forever keeps the larger one. A float
  placed from the end of its parent, such as with `bottom: 0`, stays where it is while `clear` makes the
  parent taller. A float as tall as its parent, such as with `height: '100%'`, stops growing when a word
  that doesn't fit beside it moves below it. A text that continues on the next page is wrapped again there when a float is beside
  it, where react-pdf keeps the lines of the page before. `clear` moves a box below the floats before it. Yoga gets the distance
  as a top margin, so the parents grow and what follows moves down. react-pdf moves only what is in the
  same element, absolutely positioned elements too, and the rest can overlap or be lost. A text moves to the next page with a float beside it that doesn't fit. When
  that float would start as low on the next page too, it is drawn past the page end with a warning.
- A higher `zIndex` is painted over a lower one and over elements without one, and a negative one under
  them, as in CSS. react-pdf paints the highest first, so it ends up at the bottom.
- An element with `display: "none"` is left out of the layout, with its bookmarks and link targets.
  react-pdf draws the text in it.
- A paragraph's lines are kept for each width it is measured at, so laying out the same page again
  doesn't break its texts again.
- An absolutely positioned text without a width in a row is as wide as its words. react-pdf breaks it after
  every word.
- Sizes are what yoga gives, and aren't corrected.
- A text looks for room beside a float for at most as many lines as it has characters, so it also
  finishes when the float ends far below it, which react-pdf can hang on.
- Fonts are font files, loaded by [`PdfAssets.layerFonts`](assets.md#fonts), and the 12 standard fonts
  react-pdf can use: Helvetica, Times and Courier, each regular, bold, italic and bold italic. Both
  are a `Font`, so layout doesn't tell them apart. The standard fonts' metrics and kerning are pdfkit's pre-converted tables, ported
  as data without the fields layout doesn't read. Fonts whose tables are the same share one: the four
  Couriers, and each Helvetica with its oblique. They cover only the
  WinAnsi encoding. Spaces outside it are drawn as a space and a minus sign as an en dash, since
  `Intl` writes both; react-pdf draws a wrong character or nothing.
- A text that holds a currency symbol outside WinAnsi, such as `₹`, also gets symbols trimmed from
  Noto Sans, Serif and Mono. Each standard font has a matching one, with its line height; Courier's
  italics share the upright ones. They are ordinary fonts in the text's list, just before Helvetica,
  and are imported only for a render with such a text.
- Each character takes the first font in the text's `fontFamily`, then Helvetica, that has it, as in
  react-pdf. A character none has fails the render with `CharacterError`, where react-pdf draws a
  wrong character or nothing; invisible ones draw nothing. Where a fallback changes the font
  inside a word, the line never breaks between the two fonts; react-pdf hyphenates there, splitting `₹500` into `₹-` and `500`. A nested text with families of
  its own uses them from its first character, where react-pdf can draw that character with the
  wrong font.
- A letter stored apart from its accent is joined before lines are broken, where the font joins the
  two. react-pdf joins them after, so it draws letters on the wrong line.
- A vowel stored as one character but drawn as two or three glyphs, such as the Bengali `ো` or the
  Thai `ำ`, counts as that many characters when lines are broken, where the font splits it, except
  some Tibetan vowels. react-pdf uses Unicode decomposition for a list of scripts instead, so it
  loses the end of Khmer and Balinese text and breaks Burmese with `ဦ` at the wrong letter. The text itself is shaped as stored, so a Thai tone mark
  follows the first part of `ำ`, where react-pdf puts it first. A `hyphenationCallback` gets the
  vowel as stored, where react-pdf passes its parts.
- A grapheme with a character no font has is drawn composed (NFC) when a font has that: text often
  stores a letter apart from its accent, and the standard fonts have only the two together. One the
  fonts have as stored isn't changed by this rule.
- `PdfRender`'s `missingCharacter` option draws a text instead of failing, for documents that hold text
  the template's author doesn't control, such as customers' names. It is off by default and a last
  resort: loading a font that has the characters is the fix. It looks for a font exactly as drawing
  does, so it never changes a text that renders without it. Each grapheme with a character no font
  has becomes one replacement, which `textTransform` doesn't change. A letter and a mark in different nested texts are two graphemes. It
  doesn't log, since the text can hold personal data.
- Marks are placed where the font says. react-pdf drops a mark's height and scales its horizontal
  offset twice, so it draws marks over the wrong part of a letter. Justifying and letter spacing add
  no room between a letter and a mark with no width of its own; react-pdf's letter spacing does.
- Everything measured in a font's units is scaled by its em: react-pdf raises a `super` text too
  far, and lowers a `sub` one, in a font whose em isn't 1000 units.
- A line can break inside a ligature that ends its run, such as the `ffi` of `Raffi`: the letters
  after the break are drawn on the next line, where react-pdf drops them. Each part is measured as it
  is drawn; react-pdf counts the whole ligature on one side of the break.
- Text ports react-pdf's text engine for left-to-right text: Knuth–Plass line breaking,
  justification, decoration and truncation. Built-ins replace its Unicode libraries:
  - text direction is always left to right, so right-to-left text renders left to right;
  - script detection uses `\p{Script=…}` regular expressions, and must split text into the same
    runs as react-pdf, since a split changes kerning;
  - emoji detection ports emoji-regex-xs's pattern, the one react-pdf uses, only so text splits
    into react-pdf's runs; drawing emoji is left out.
- Hyphenation is English, on by default, as in react-pdf: Liang's algorithm with react-pdf's
  English patterns, ported as data. A text's `hyphenationCallback` replaces it. The `hyphens` style,
  which react-pdf lacks, turns it off with `"none"` for everything below an element: it's a style
  because it belongs to the template and inherits as the font does, where react-pdf registers a
  callback for the whole process. As in CSS, a line still breaks after a hyphen the text has, but
  not at a soft hyphen, and between ideographs. A text's own callback wins over it. Hyphenated words
  are cached for one render, where react-pdf caches them for the process, so the cache can't grow
  with every document a server renders.
- Chinese and Japanese text breaks between characters in nested texts, and after an inline image or an
  emoji such as `✨`, where react-pdf keeps the characters together and overflows the box.
- A text is broken into lines again when yoga gives it another width, and aligned in the box it ends
  up in. react-pdf keeps the lines and alignment of the first width yoga asks about, so text
  can run out of its box. A text only drops lines for its own `height`, `maxHeight` or `maxLines`;
  react-pdf also drops those its parent has no height for.
- Text and images sit inside their border, where react-pdf draws them over it. An
  `imageBackground`'s image covers its border, as in react-pdf.
- Text with characters above U+FFFF, such as `𠮷`, is cut where its line breaks. react-pdf cuts it a
  character late for each one, so letters are drawn on the wrong line.
- Page breaking ports react-pdf's default engine: `wrap`, `break`, `fixed`, `minPresenceAhead`,
  `orphans`, `widows`, and the `render` prop that draws page numbers. Its placement props are one
  model: a fixed element repeats on every page, and setting `break`, `wrap` or `minPresenceAhead`
  beside `fixed`, which react-pdf ignores, is a defect. An image never wraps.
- `render` takes the page numbers and returns what the element holds, built with the template's
  `h`, so an element with `render` holds no children, and a nested text can't have one. Each call
  is rendered as the template is, so a failure fails the render with `RenderError`, and its images
  load through the render's image loader. react-pdf calls it with only `pageNumber` while it
  splits pages, and with every number once they exist; `PageNumbers` tags the two calls
  `Splitting` and `Final`, so a template can't read a total that isn't known yet.
- An element that can't wrap and is taller than the page overflows it, logged with
  `Effect.logWarning` where react-pdf calls `console.warn`.
- Where react-pdf moves content to the next page forever, so it hangs, the port places it. A
  split makes progress when it leaves the next page fewer elements, lines or pending `break` and
  `wrap: false` props than any page before it, or shorter content. When it makes none, the split is retried with the
  first element put on this page, a text with at least one line; when that makes none either,
  the first element is put on this page whole, overflowing it with the warning, or split if it is
  inside another element and can be. That covers a
  text whose `orphans` don't fit on an empty page, and a box pushed below the page by its
  margin. `render` output cut by the end of a
  page isn't asked for again while pages are split, nor is a `render` inside it, so it ends too.
- `render` output cut by the end of a page keeps what the `Splitting` call returned, and the rest
  goes on the next page, where react-pdf draws all of it again on each page, or hangs. A `render`
  inside it still gets the `Final` numbers. Output counts towards the page's height while pages are
  split, so output that doesn't fit is split like other content. react-pdf counts only
  the content without it, then shrinks everything to make room or lets the output overflow.
- When the `Final` call of `render` returns more than the `Splitting` call did, the pages are already
  split, so the output can run over what follows it. In a row, an element without a width of its own grows
  to hold it, and the columns after it move over.
- Content cut by the end of a page keeps none of its bottom padding, border and margin on this page
  and none of its top ones on the next, and a `height`, `minHeight` or `maxHeight` is shared out
  between the pieces: what moves early to the next page takes its share of the height with it.
  react-pdf leaves gaps there, and repeats a `minHeight` on each page.
- Everything inside a row, a page that is one included, or inside a view as wide as its content, keeps the width and horizontal
  place it had before the page was cut, so the rest continues where it was. react-pdf works both out
  again from what is left, so columns widen, move or are dropped. `page-breaks/nested-boxes.test.ts`
  checks the rule: random documents have the same words at the same horizontal places on short pages as on one tall page.
- The columns of a row, or of a line of a row that wraps, are split side by side. When one of them
  fits nothing before the page end, they all move to the next page, unless they are already the first
  content of the page. A column with `break` goes to the next page with the columns after it, and those
  before it stay. `wrap: false` on the row keeps it from being split at all.
- Content that can't wrap moves to the next page from inside a row or view too, where react-pdf lets it
  hang off the page. In a row, or growing in a column, it counts as tall as its own content, not as tall
  as the longest column stretches it, so one that crosses the page end is laid out on its own first. One
  with a height of its own keeps it.
- A column whose content starts below the page end is drawn as an empty box until then. A `column-reverse`
  view is split from its top, where react-pdf goes through its children in the order they are written.
- An element that fits stays on its page when only its bottom margin crosses the page end, unless it sets
  `minPresenceAhead`. react-pdf moves it to the next page.
- Percentage heights, offsets and absolute positions inside a cut view are measured from the whole
  view, not from its piece on each page, except those of `fixed` elements. On a page they are measured
  from each page. An absolutely positioned element inside a view goes on the page its place falls on, and one that
  can't wrap and is taller than a page is drawn there with a warning. One with a percentage height, or
  both `top` and `bottom`, ends with its view on each page instead.
- A `fixed` element in a column repeats after the content before it, which leaves it room on every
  page. react-pdf leaves none, and draws it over the text.
- A page with `wrap: false` keeps its size, its content overflowing it, where react-pdf shrinks
  it to its content. A page without a height never splits and grows to fit, where react-pdf puts
  each element that can't wrap, and each `break`, on a page of its own with a warning. It fits what
  the `Final` call of `render` returns, where react-pdf fits the `Splitting` one.
- A `render` inside `render` output is called too and drawn, where react-pdf draws nothing.
- effect/ui joins adjacent strings of one element, so `children("a", " ", "b")` is one string,
  where react-pdf keeps three runs: the page looks the same, but its bytes differ.
- react-pdf resolves every style again on each relayout, so a unitless `lineHeight` is multiplied
  by the font size again each time a text is laid out anew, as a `render` text or a text beside a
  float is. The port resolves styles once.
