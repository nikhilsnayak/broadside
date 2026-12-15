# PDF assets

Owns how images are loaded, for `h.image` and `h.imageBackground`, and fonts once custom fonts
exist.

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
- Tests replace `PdfAssets` with an in-memory map.
- Images are PNG and JPEG, decoded as react-pdf's image package and pdfkit do, with
  `DecompressionStream("deflate")` and `CompressionStream("deflate")` where pdfkit inflates and
  deflates PNG data. Node's streams are zlib, as pdfkit's are, so the bytes match react-pdf's
  there.
- A render loads each request once and embeds it once: a URL and its method, headers and body.
  react-pdf shares by URL alone, so a second request for a URL with other options gets the first
  one's image; here each request is sent. An image inside a text shares it too, where react-pdf
  embeds it again each time it's drawn. Bytes are decoded and embedded for each image, as a
  react-pdf `Buffer` is; a `data:` URL is a request, embedded once. react-pdf's `{ data, format }`
  and `Blob` sources are left out. There's no cache across renders: a custom layer can add one.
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
- PNG data with bytes after its compressed stream fails to decode where react-pdf draws it,
  because the platform's `DecompressionStream` rejects them and zlib ignores them. Only PNGs that
  need their pixels split or decoded are affected: those with alpha, a palette with transparency,
  or interlacing.
