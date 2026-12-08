# Rendering

Owns what `render` outputs and when it fails. Precedents: `renderToHtml` in
`vendor/effect/packages/effect/src/ui/html/HtmlServer.ts` and its writer in `html/internal/server.ts`,
for how a tree becomes HTML; react-email's `render` in `vendor/react-email/packages/render/`, for
what the HTML is.

## Output

The HTML is byte-for-byte what react-email renders for the same email, without React's comment
markers: `<!--$-->`, `<!--/$-->`, `<!--html-->`, `<!--head-->`, `<!--body-->`, and `<!-- -->` between
adjacent text. So escaping, attribute order, `/>` on void tags, which attributes are left out and how
styles are written all follow React's server renderer.

The render runs effect/ui's `Renderer.prerender` and writes its tree, as `renderToHtml` does. Its
data comes through props: it waits for nothing.

## Differences from react-email

- An email has one `<title>`: see [Head](head.md#preview-and-title).
- A root that isn't `<body>` is put in a `<body>`, where react-email writes none.
- A URL attribute, such as `href` or `src`, holding a `javascript:` or `vbscript:` URL is left out,
  as `Html` does.

## Failure

Unimplemented: `render` never renders a fallback. A child that fails, an instance that misses the
render, a `<body>` anywhere but the root, or a head conflict no ancestor settles fails the render
with `RenderError`. A template whose requirements aren't empty, such as one using a Query, doesn't
compile. An email is sent once and can't repair itself, unlike a page the browser hydrates.

## Evidence

Tests take their expected output from react-email's spec snapshots, or from rendering the same email
with the react-email version in `scripts/sync-vendor.ts`, and remove React's markers.
