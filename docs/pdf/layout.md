# PDF layout

Owns how a document is laid out: styles, units, flexbox, floats, fonts, text and page breaking.

The references are react-pdf's `layout`, `stylesheet`, `textkit`, `font` and `hyphenate` packages
(`vendor/react-pdf/packages/`) and pdfkit's fonts (`vendor/pdfkit/lib/font`).

- Layout ports react-pdf's layout steps in their order, leaving out SVG, page templates and the
  experimental pagination engine. A page is laid out first as tall as its content, then split,
  and each page it makes is laid out again at its size's height. A page that never splits is laid
  out again too, to make room for text that flowed around a float. A relayout keeps each text's
  lines, so yoga measures a text that flowed around a float at its wrapped height, each box's
  percentage radii, and its padding and margins where yoga gives none, as react-pdf does. So a
  split piece keeps the padding of its cut edge for placing its text or background image, though
  that edge's padding no longer takes up room. Radii are limited to half the box after floats, as
  react-pdf limits them when drawing.
- After the first layout, a page whose elements stack plainly in columns lays out only the content the
  next page needs, so a long document takes time in proportion to its pages. Anything that lets later
  content move earlier content, such as a float, a percentage height, `minHeight` or `flexBasis`, lays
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
- Floats port react-pdf's: a floated box is absolutely positioned, then moved to its parent's
  left or right edge, ignoring the parent's padding, as in react-pdf. Each text after a float
  among its siblings flows around every float among them, before or after it, since react-pdf
  shares one list of them. `shapeOutside` resolves against the float's box, and `clear` moves a
  box and the siblings after it down, growing the parent, a page included, by as much. An empty
  text after a float, which react-pdf hangs on, is laid out empty. A text looks for
  room beside a float for at most as many lines as it has characters, so it also finishes when the
  float ends billions of points below it, which react-pdf hangs on too.
- Boxes that far apart come from a rounding error in `yoga-layout`: when a container's children
  overflow it even at their minimum sizes, it can make them far longer than the container. They are
  drawn that long, as react-pdf draws them.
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
- A text is measured by yoga with react-pdf's measure function, so its lines are those of the
  first width yoga asks about, and a text in a shrinking container keeps react-pdf's alignment
  offset.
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
  `wrap: false` props, or shorter content. When it makes none, the split is retried with the
  first element put on this page, a text with at least one line; when that makes none either,
  the first element is put on this page whole, overflowing it with the warning. That covers a
  text whose `orphans` don't fit on an empty page, a box pushed below the page by its margin, and
  a box whose `height` or `minHeight` is taller than the page. `render` output cut by the end of a
  page isn't asked for again while pages are split, nor is a `render` inside it, so it ends too.
- `render` output cut by the end of a page keeps what the `Splitting` call returned, and the rest
  goes on the next page, where react-pdf draws all of it again on each page, or hangs. A `render`
  inside it still gets the `Final` numbers. When the content without it is taller than the page,
  flowing output takes its full height, where react-pdf shrinks everything to make room for it.
  When that content fits, output too tall for the page overflows it, as in react-pdf.
- When a page with `render` output is laid out for the last time, output that no longer fits its
  space can lose its last words. This can happen when an element too tall for the page was put there
  whole, such as one with `wrap: false` or one whose first child has `break`; when the output
  fits, but the bottom margin of it or of an element around it crosses the end of the page; when a
  `fixed` element in the flow, such as a footer, follows it; when the content without the output
  fits on the page, but not with it; or when the `Final` call returns more than the `Splitting`
  call did.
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
