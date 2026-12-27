# PDF rendering

Owns what `PdfRender.render` produces, what it matches and how that is proven. `PdfRender` and the
writer are built.

The references are react-pdf's `render` package and the parts of pdfkit it drives
(`vendor/react-pdf/packages/render`, `vendor/pdfkit/lib`).

- `PdfRender.render(Template, props, options?)` returns
  `Effect<Uint8Array<ArrayBuffer>, RenderError | PdfAssets.AssetError | CharacterError, R>`: the
  finished file, in the type `Response` and `Blob` take. It waits for everything and fails as
  [`EmailRender.render`](../email/rendering.md#waiting-and-failure) does.
  `compress`, on by default, compresses the content streams. `missingCharacter` is in
  [Layout](layout.md).
- Each render is a `PdfRender.render` span. Email renders have
  [none](../email/rendering.md#tracing): there a span is a measurable part of the time, while a PDF
  takes tens of milliseconds.
- `creationDate` defaults to the `Clock`'s time, so a test with `TestClock` renders the same bytes
  each run.
- Drawing produces each page's content as a list of PDF operators, a value the writer then
  serializes, rather than calling a drawing context as react-pdf calls pdfkit. A page also lists
  the resources its content names, in the order it first names them.
- Drawing ports react-pdf's backgrounds, borders, overflow clipping, transforms, text (lines,
  runs, their backgrounds, glyphs and decoration lines) and `debug` boxes. A debug label is drawn
  as pdfkit's `text()` draws a line, in the last font used, as in react-pdf. react-pdf's pdfkit
  starts a blank page when the label falls within a line of the page's bottom; the port doesn't.
  pdfkit numbers opacity states across the document and writes each when it is first used, before
  the page that uses it; drawing keeps the same numbering, and the writer writes each state before
  the first page that names it. Fonts are numbered in the order they are first used, Helvetica
  always `F1`, and written once, after the metadata, as pdfkit writes them when the document ends.
- A font knows its own PDF objects, through `Font.program`: a standard font is named, and a font
  file is embedded as pdfkit embeds one, a subset of the glyphs drawn with a `ToUnicode` map. The
  width of its missing glyph is scaled to the em, which pdfkit forgets, so the bytes differ there
  when the em isn't 1000 units.
- Names are escaped as the PDF format asks, where pdfkit writes them as they are, so a font or family
  with any name makes a valid file.
- Images are drawn as react-pdf's `renderImage` and pdfkit's `image()` draw them: clipped to the
  box's rounded corners, inside its border, sized by `objectFit`, and turned by a JPEG's EXIF orientation. pdfkit
  writes an image's objects when it is first embedded, before the opacity state set for it, and
  names it in the page's resources after that state; the canvas records both, so the writer keeps
  both orders.
- Links and named destinations are ported from react-pdf's `setLink` and `setDestination`. A link's
  rectangle goes through the current transformation matrix, as pdfkit's `_convertRect` does, so a
  link under a transform covers its box's bounding box. pdfkit writes each link's action and
  annotation when it is drawn, between the page's opacity states; the writer keeps that order.
  Destinations are written in the document's `Dests` name tree, the last of a repeated name
  winning.
- The writer ports the parts of pdfkit that react-pdf drives: objects, pages, the cross-reference
  table, metadata, fonts, images, links and vector drawing. It uses web APIs only:
  `CompressionStream("deflate")` compresses, so writing is asynchronous.
- The document ID is pdfkit's: an MD5 of the creation date and the metadata. The MD5 is
  `Digest.md5.implementation` from `effect/crypto`, a plain function; its type allows `undefined`, so
  the writer checks for it.

## Evidence

With `compress` off, the output matches react-pdf 4.9.2's byte for byte for the same document,
given a fixed `creationDate` and an explicit `creator` and `producer`, except where the
[layout](layout.md) differs on purpose, as for floats. Those parts have tests of their own. The expected bytes come from
react-pdf run in a scratch project whose `toBuffer` is patched to render with compression off,
since its public API always compresses. The tests keep them as goldens, as email's tests keep
react-email's HTML: each document they compare, as the PDF file react-pdf wrote, in
`packages/pdf/test/fixtures`.

pdfkit compresses the pixels it rewrites, to split off a PNG's transparency or undo its
interlacing, even with compression off, and so does the port. Those streams are compared
compressed, so the goldens need a runtime whose `CompressionStream` is zlib, such as Node.

Where the port fixes a react-pdf bug that changes bytes, the scratch project patches react-pdf,
pdfkit or png-js the same way behind an environment variable, and the goldens come from the patched
run: `RP_FIX_LEFT` writes a bookmark's `left` as given, `RP_SHARE_INLINE` embeds an image inside a
text once, shared with block images, and `RP_FIX_TRANSPARENT_COLOR` reads a gray or RGB PNG's
transparent color as 16-bit samples and keeps palette color 255 opaque.

With compression on, the PDF examples, but for four whose layout differs on purpose, match the
published react-pdf's output byte for byte in Node, whose `CompressionStream` is zlib, as pdfkit's compressor is:
[Examples](../engineering/examples.md).

## Differences from react-pdf

- On a runtime whose `CompressionStream` isn't zlib, compressed streams differ in their bytes;
  they decompress to the same content.
- `creator` and `producer` default to `@broadside/pdf`, not `react-pdf`.
- `textIndent` takes units, such as `"1cm"`; react-pdf passes a unit string through and lays the
  text out at a width that isn't a number.
- Where react-pdf crashes on input it doesn't expect, such as justifying a line wider than an
  indent leaves room for, the port lays the text out instead.
