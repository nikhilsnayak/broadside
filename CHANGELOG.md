# Changelog

Every package shares one version. Each section lists what changed for users, by package.

## 0.2.0

- `@broadside/email`:
  - **Breaking:** `EmailRender.plainText` and `renderParts` write headings as they are in the template,
    not in capitals.
  - **Breaking:** the plain text leaves out a `tel:` URL when the link's text shows the same number, so
    `+1 (202) 555-0143` linked to `tel:+12025550143` is written once. A link such as "Call us" keeps
    it.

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
