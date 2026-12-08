# PDF assets

Owns how images are loaded, and fonts once custom fonts exist. Not implemented yet:
[Status](../status.md) tracks it.

The precedent is effect/ui's `HtmlImages` and `HtmlFiles`: services with a default that a layer
replaces (`vendor/effect/packages/effect/src/ui/html`).

- Loading goes through `PdfAssets`, a service with a default, so `PdfRender.render` needs no layer
  for it.
- The default loads bytes, `data:` URLs, and `http:` and `https:` URLs through the global `fetch`.
  A file path fails with an error that names `PdfAssets.layerPlatform`.
- `PdfAssets.layerPlatform` loads URLs through effect's `HttpClient` and paths through its
  `FileSystem`. The user provides those, for instance with `NodeServices.layer` and
  `FetchHttpClient.layer`, or the browser and Bun equivalents.
- Tests replace `PdfAssets` with an in-memory map.
- Images are PNG and JPEG, decoded as react-pdf's image package does, with
  `DecompressionStream("deflate")` for PNG data.
