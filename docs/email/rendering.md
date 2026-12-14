# Email rendering

Owns what `render` and `plainText` output and when they fail. Precedents: `renderToHtml` in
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
- `Markdown` parses with effect/ui's `MarkdownParser`, not `marked`, and builds its elements with
  `h` rather than injecting HTML. For ordinary CommonMark with GFM tables and strikethrough, its
  output matches react-email's, with `<br/>`, `<hr/>`, `<img …/>` and `&#x27;` as everywhere else,
  and no `data-id="react-email-markdown"`. It differs where `marked` passes more through or the
  parsed document records less:
  - Raw HTML, and a link or image whose URL `Markdown.isAllowedUrl` rejects, are written as text,
    not markup. An HTML comment is left out. An entity is written as its character.
  - A list is loose, with paragraphs in its items, only when an item has two paragraphs. The
    document doesn't record the blank lines that otherwise loosen a list.
  - A `markdownCustomStyles` value that is `undefined`, `null`, `false` or `""` is left out, as in
    `.style()`, where react-email writes it.
  - The source is a `source` prop, not children, so it's typed as a string.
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

## Plain text

`plainText` renders the same tree to the text part of an email. It is a separate function, not a
`render` option, because it returns different content; react-email has deprecated its `plainText`
option for a standalone `toPlainText` too. It walks the rendered tree rather than parsing the HTML, so it needs no parser.

For ordinary templates, the text is what react-email's default `toPlainText` (html-to-text with
react-email's selectors) gives for the HTML `render` writes. `src/internal/plainText.ts` is a
line-by-line port of react-email's in-house `unstableToPlainText` in
`packages/render/src/shared/utils/`, which approximates html-to-text, walking the rendered tree in
place of parsed HTML. It puts right where that port differs from html-to-text:

- Headings are in capitals, and `h4` to `h6` have one blank line before them, not two.
- A link's URL is left out when it equals the link's words joined without spaces, before capitals.
  The URL is trimmed.
- An empty list writes nothing.
- `div`, `section`, `article`, `aside`, `header`, `footer`, `main`, `nav` and `form` have one line
  break before and after, not two.
- A list item keeps the line breaks at its start and end, and a list ends with its own line breaks,
  whatever its last item ends with.
- Whitespace at the start of a line after a `<br>` is left out.

Like `unstableToPlainText`, it doesn't follow html-to-text for: `ol type`, a `start` that isn't a
number, a link inside `<pre>`, and list children that aren't `<li>`.

There is no `pretty` output. react-email has deprecated its `pretty` option, its standalone `pretty`
runs Prettier, which the library can't depend on, and reindenting HTML adds whitespace that shows
between inline elements. Run a formatter over the string to read it.

## Evidence

Tests take their expected output from react-email's spec snapshots, or from rendering the same email
with the react-email version in `scripts/sync-vendor.ts`, and remove React's markers. Plain-text tests
take theirs from react-email's `toPlainText` run on the HTML `render` writes for the same template.
