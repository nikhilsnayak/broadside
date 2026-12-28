# Changelog

Every package shares one version. Each section lists what changed for users, by package.

## 0.3.0

- Both packages need `effect` 4.2.2 or later.
- `@broadside/email`:
  - A component defined with `elements: Email` renders. It crashed before.
  - `h.mso` inside `h.mso`, such as a `Button` in Outlook-only markup, no longer shows Outlook's markup in
    other clients.
  - `Markdown` leaves out an empty link or image title.
  - `plainText` finishes on a list with a very large `start`, and is fast on long runs of line breaks in a
    quote.
- `@broadside/pdf`:
  - Text is no longer lost or put on the wrong line when it has Thai, Lao, Bengali, Khmer or similar
    vowels, letters stored apart from their accents, characters above U+FFFF, or a line break inside a
    ligature such as `ffi`. Lines can break at different places.
  - Chinese and Japanese text wraps inside nested texts and after images and emoji.
  - `render` output that doesn't fit on its page with the rest of the content, or is taller than the page,
    is split like other content. Before, text could be lost or overlap, and the render could run forever.
    A document that uses `render` can have more pages, and its page breaks can move.
  - **Breaking:** a float sits inside its parent's padding. It was drawn over it.
  - **Breaking:** a higher `zIndex` is painted over a lower one. The highest was painted first, under
    everything else.
  - An element with `display: "none"` is left out completely. Text inside it was drawn before.
  - **Breaking:** `clear` makes room for the box it moves: its parents grow, and what follows them moves down.
    Before, text could overlap a float or be lost. It no longer moves absolutely positioned elements.
  - **Breaking:** an element stays on its page when only its bottom margin doesn't fit. It was moved to the
    next page.
  - **Breaking:** text and images sit inside their own border. They were drawn over it.
  - **Breaking:** content cut by the end of a page splits differently, so page breaks can move. What is
    left keeps its width and place on the next page, and what stays doesn't move when `justifyContent` is
    set. Columns of a row are split side by side, and when one
    of them fits nothing before the page end, such as an image, the whole row moves to the next page. What
    can't wrap no longer hangs off the page, padding isn't repeated at the cut, and `minHeight` is shared
    out between the pages, as `height` is. Percentage heights and absolute positions inside a view are
    measured from the whole view, and an absolutely positioned element inside it goes on the page its
    place falls on. One directly on the page moves on with the content before it.
  - A percentage `minHeight` or `maxHeight` on a page's own elements is measured from the page.
  - An absolutely positioned text in a row no longer breaks after every word.
  - A `fixed` element after other content, such as a footer, no longer covers it.
  - Text no longer runs out of its box when `alignSelf`, `textAlign` or `maxWidth` changes its width, and
    no longer loses lines because the box around it is short.
  - A page without a height grows to fit its `render` output.
  - A text far above the bottom of a float no longer hangs the render.
  - `List` skips `false`, `null` and `undefined` items. The index `marker` gets counts only the items drawn.
  - A `textDecoration` line that a nested text sets again is drawn.
  - The transparent color of gray, RGB and palette PNGs is read correctly, and interlaced PNGs are drawn
    correctly. A 16-bit PNG with a transparent color and extra bytes after its data now fails to load.
  - `PdfAssets.layerPlatform` keeps the `content-type` a request gives.
  - An image passed as the same `Uint8Array` several times is stored once. Rendering many different large
    images as bytes takes more memory.
  - Long documents render faster, those made of rows about twice as fast. Long columns beside each other
    take about 1.4 times as long, as each is split at every page end.

## 0.2.0

- `@broadside/email`:
  - **Breaking:** `EmailRender.plainText` and `renderParts` write headings as they are in the template,
    not in capitals.
  - **Breaking:** the plain text leaves out a `tel:` URL when the link's text shows the same number, so
    `+1 (202) 555-0143` linked to `tel:+12025550143` is written once. A link such as "Call us" keeps
    it.
- `@broadside/pdf`:
  - `Pdf.Style` has `hyphens`: `"none"` on a page, view or text keeps the words of every text in it
    whole. The default, `"auto"`, hyphenates as before.
  - `PdfRender.render` takes `missingCharacter`, a text such as `"?"` to draw in place of a character no
    font has. Without it, the render fails with `CharacterError` as before.
  - A letter stored apart from its accent, such as `e` and U+0308, is drawn as one character when no
    font has the accent but one has the letter with it. It failed the render before.

## 0.1.0

First release.

- `@broadside/email`:
  - `Email`: the email vocabulary on `h`, `h.mso` for Outlook-only markup, and `Email.template`.
  - `EmailHead`: head entries for the preview text, fonts, meta tags, styles, language and direction.
  - `EmailRender`: `render` to an HTML document, `plainText` to the email's text part, and
    `renderParts` to both from one render.
  - `@broadside/email/kit`: `Body`, `Container`, `Section`, `Row`, `Column`, `Heading`, `Text`,
    `Hr`, `Img`, `Link`, `Button`, `CodeInline` and `Markdown`.
- `@broadside/pdf`:
  - `Pdf`: the PDF vocabulary on `h` (`document`, `page`, `view`, `text`, `link`, `image` and
    `imageBackground`), and `Pdf.template`.
  - `PdfRender`: `render` to the bytes of a PDF file.
  - `PdfAssets`: the `Assets` service images and fonts load through, over HTTP by default, and
    `layerPlatform` to read files too, and `layerFonts` to draw text in font files.
  - `@broadside/pdf/kit`: `Table`, `List`, `PageNumber` and `Watermark`.
