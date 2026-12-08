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

The render runs effect/ui's `Renderer.prerender` and writes its tree, as `renderToHtml` does.

## Differences from react-email

- An email has one `<title>`: see [Head](head.md#preview-and-title).
- A root that isn't `<body>` is put in a `<body>`, where react-email writes none.
- `Column` writes no `data-id="__react-email-column"`: nothing reads it.
- A `Text` style can't remove its 16px top or bottom margin, since a removed property leaves no trace
  in the style; `0` gives none.
- `Button`'s Outlook spacing writes `hidden=""` for a bare `hidden`, and hair and zero-width spaces
  as characters, not `&#8202;` and `&#8203;` entities. The document is UTF-8, and react-email's
  preview writes its invisible characters the same way.
- A URL attribute, such as `href` or `src`, holding a `javascript:` or `vbscript:` URL is left out,
  as `Html` does.

## Waiting and failure

The render follows react-email's: it waits for the whole template, then fails on any error rather
than write a fallback. An email is sent once and can't repair itself, unlike a page the browser
hydrates.

- It waits with no budget: provided Layers, queries and `Component.lazy` children finish before the
  HTML is written, so the render is asynchronous. Work that never settles keeps it waiting; a
  caller bounds it with `Effect.timeout`. A template that needs services lists them in its
  requirements, and the caller provides them.
- An instance that fails, in its view, its `init` or a Layer it provides, fails the render with
  `RenderError`, which lists every failure with its cause.
- A fallback the template chose still renders: a Layer failure its `onFailure` handles, and a Layer
  kept off the server with `{ server: false }`, and a query's typed failure, which the view reads as
  data. A lazy module that fails to load also renders its
  fallback, unreported.
- A head conflict leaves its slot unset and goes to `Query.Problems`, as in `Html`.

## Evidence

Tests take their expected output from react-email's spec snapshots, or from rendering the same email
with the react-email version in `scripts/sync-vendor.ts`, and remove React's markers.
