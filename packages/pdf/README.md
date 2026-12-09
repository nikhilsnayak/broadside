# `@broadside/pdf`

PDF documents for `effect/ui`: a PDF vocabulary and a renderer to the bytes of a PDF file. It isn't
published yet.

## Modules

- `Pdf`: `Pdf.component`, `Pdf.H`, `document`, `page`, `view` and `text` on `h`, their props and
  styles, and `Pdf.Host`
- `PdfRender`: `render`, from a template and its props to a PDF file, and `RenderError`

## Credits

`@broadside/pdf` is a port. Each ported module credits its source, and the full license texts are
in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

| Ported from                                                                    | What                                                | License                                                                              |
| ------------------------------------------------------------------------------ | --------------------------------------------------- | ------------------------------------------------------------------------------------ |
| [react-pdf](https://github.com/diegomura/react-pdf)                            | Elements, props, styles, layout, text and rendering | MIT, Copyright (c) 2017-present Diego Muracciole                                     |
| [pdfkit](https://github.com/foliojs/pdfkit)                                    | The PDF writer, standard fonts and image embedding  | MIT, Copyright (c) 2014 Devon Govett                                                 |
| [png-js](https://github.com/foliojs/png.js)                                    | PNG decoding                                        | MIT, Copyright (c) 2017 Devon Govett                                                 |
| [color-string](https://github.com/Qix-/color-string)                           | Color parsing                                       | MIT, Copyright (c) 2011 Heather Arthur                                               |
| [color-name](https://github.com/colorjs/color-name)                            | Named colors                                        | MIT, Copyright (c) 2015 Dmitry Ivanov                                                |
| [hsl-to-hex](https://github.com/davidmarkclements/hsl-to-hex)                  | HSL to RGB conversion                               | ISC in its readme, MIT in its package metadata, by David Mark Clements               |
| [hsl-to-rgb-for-reals](https://github.com/davidmarkclements/hsl_rgb_converter) | HSL to RGB conversion                               | ISC, by David Mark Clements                                                          |
| [hyphen](https://github.com/ytiurin/hyphen)                                    | American English hyphenation patterns               | ISC, Copyright (c) 2021 Yevhen Tiurin                                                |
| [hyph-utf8](https://www.hyphenation.org/tex)                                   | The patterns themselves                             | Free to copy with the notice kept, Copyright (C) 1990, 2004, 2005 Gerard D.C. Kuiken |
| [emoji-regex-xs](https://github.com/slevithan/emoji-regex-xs)                  | The emoji pattern                                   | MIT, Copyright (c) 2024 Steven Levithan                                              |
| Adobe Core 14 AFM files                                                        | Standard font metrics                               | Free to use with the notice kept, Copyright (c) 1985-1997 Adobe Systems Incorporated |
