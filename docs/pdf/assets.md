# PDF assets

Owns how images are loaded, for `h.image` and `h.imageBackground`, and how font files are.

The precedent is effect/ui's `HtmlImages` and `HtmlFiles`: services with a default that a layer
replaces (`vendor/effect/packages/effect/src/ui/html`).

- Loading goes through `PdfAssets.Assets`, a `Context.Reference` with a default, so
  `PdfRender.render` needs no layer for it. It loads a request: a URL or path with react-pdf's
  request options. Bytes and `data:` URLs are decoded without it.
- The default loads `http:` and `https:` URLs through the global `fetch`. A file path fails with
  an error that names `PdfAssets.layerPlatform`.
- `PdfAssets.layerPlatform` loads URLs through effect's `HttpClient` and paths through its
  `FileSystem`. The user provides those, for instance with `NodeServices.layer` and
  `FetchHttpClient.layer`, or the browser and Bun equivalents.
- `data:` URLs are decoded with effect's `Base64`, allowing spaces and missing padding as browsers
  do.
- Tests replace `PdfAssets` with an in-memory map.
- Images are PNG and JPEG, decoded as react-pdf's image package and pdfkit do, with
  `DecompressionStream("deflate")` and `CompressionStream("deflate")` where pdfkit inflates and
  deflates PNG data. Node's streams are zlib, as pdfkit's are, so the bytes match react-pdf's
  there.
- A render loads each request once and embeds it once: a URL and its method, headers and body.
  react-pdf shares by URL alone, so a second request for a URL with other options gets the first
  one's image; here each request is sent. An image inside a text shares it too, where react-pdf
  embeds it again each time it's drawn. A `data:` URL is a request, embedded once. react-pdf's
  `{ data, format }` and `Blob` sources are left out. There's no cache across renders: a custom
  layer can add one.
- A `Uint8Array` used for several images is decoded and embedded once per render too, where react-pdf
  embeds a `Buffer` for each image. Only the same object is shared: two arrays with equal bytes are
  two images, since comparing every array with every other costs time that few documents gain from.
  Its bytes are copied when an image first uses it and compared with that copy on each later use, so
  an array changed in between, as a `render` that reuses one can, is another image.
- `AssetError` names its source as an `AssetSource`: a URL or path, bytes, or a `data:` URL,
  which its message shortens to its media type. Its `reason` says why, as a tagged error
  `Effect.catchReason` matches: `LoadError` when the bytes can't be fetched or read,
  `UnsupportedError` when they aren't a PNG or JPEG or a base64 `data:` URL of one, or are one in
  a color model Broadside can't draw, such as a JPEG that isn't gray, RGB or CMYK, and
  `CorruptError` when they can't be read. Its `cause` is its reason's, so a log shows both.
- An image that can't be loaded or decoded fails the render with `AssetError`, where react-pdf
  logs a warning and draws nothing: a PDF missing an image is a bug to report. A PNG with a color
  type the format doesn't define, a palette PNG without a palette, PNG data that doesn't decode, and
  a JPEG that isn't gray, RGB or CMYK fail too, where react-pdf writes a broken image or throws.
- A truecolor PNG's palette is a suggestion, as the PNG format says, so it is drawn in RGB; react-pdf
  writes it as a palette image, which draws wrong.
- The pixels of an interlaced PNG up to 4 pixels wide, below 8 bits or with a transparent color, and
  the transparency of a palette PNG below 8 bits, are decoded as the PNG format says; react-pdf
  draws them wrong or fails.
- PNG data with bytes after its compressed stream fails to decode where react-pdf draws it,
  because the platform's `DecompressionStream` rejects them and zlib ignores them. Only PNGs that
  need their pixels split or decoded are affected: those with alpha, a palette with transparency,
  a 16-bit transparent color, or interlacing.
- A gray or RGB PNG's transparent color is read as 16-bit samples, and palette colors its
  transparency doesn't list are opaque, as the PNG format says. react-pdf reads the color as bytes,
  so it writes 0 for gray 36 and six values for an RGB color, and draws palette color 255
  transparent.
- A 16-bit PNG's transparent color is written as a soft mask, where react-pdf writes a color mask:
  Poppler and Ghostscript ignore a color mask at 16 bits and draw the image opaque.

## Fonts

- `PdfAssets.layerFonts` takes font files keyed by family, style and weight, where react-pdf has a
  global `Font.register`. A face can't be given twice, and every family has a normal style. It loads
  them all when it is built, through `PdfAssets.Assets`, and parses them with fontkit, so a font
  that can't be read fails there with `AssetError`, and renders that share the layer share the
  fonts. react-pdf loads a font when a document first uses it and fails that render.
- fontkit reads a font's tables only when they're needed, so loading checks that every table is
  whole, shapes a text and writes a subset, to find damage then rather than during a render. Damage
  fontkit meets only when a glyph is drawn fails that render with the same `AssetError`. Damage that
  still parses draws the wrong shape.
- fontkit is imported when fonts load, so a bundle that draws only standard fonts doesn't start with
  it.
- It replaces `Fonts`, an internal `Context.Reference` whose default knows the standard fonts. A
  family that is neither is a defect, since the template names something that doesn't exist.
- A font needs TrueType or CFF outlines, so CFF2, as in a variable OpenType font, and bitmap fonts
  are refused. Formats are known by their signature. WOFF2 is refused too: fontkit crashes writing a subset of one
  that holds a composite glyph, such as an accented letter.
