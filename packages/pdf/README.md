# `@broadside/pdf`

PDF documents for `effect/ui`: a PDF vocabulary and a renderer to the bytes of a PDF file. It isn't
published yet.

## Modules

- `Pdf`: `Pdf.component`, `Pdf.H`, `document`, `page` and `view` on `h`, their props and styles, and
  `Pdf.Host`
- `PdfRender`: `render`, from a template and its props to a PDF file, and `RenderError`

## Credits

`@broadside/pdf` is a port. Each ported module credits its source, and the full license texts are
in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

| Ported from                                                                    | What                                          | License                                                                |
| ------------------------------------------------------------------------------ | --------------------------------------------- | ---------------------------------------------------------------------- |
| [react-pdf](https://github.com/diegomura/react-pdf)                            | Elements, props, styles, layout and rendering | MIT, Copyright (c) 2017-present Diego Muracciole                       |
| [pdfkit](https://github.com/foliojs/pdfkit)                                    | The PDF writer                                | MIT, Copyright (c) 2014 Devon Govett                                   |
| [color-string](https://github.com/Qix-/color-string)                           | Color parsing                                 | MIT, Copyright (c) 2011 Heather Arthur                                 |
| [color-name](https://github.com/colorjs/color-name)                            | Named colors                                  | MIT, Copyright (c) 2015 Dmitry Ivanov                                  |
| [hsl-to-hex](https://github.com/davidmarkclements/hsl-to-hex)                  | HSL to RGB conversion                         | ISC in its readme, MIT in its package metadata, by David Mark Clements |
| [hsl-to-rgb-for-reals](https://github.com/davidmarkclements/hsl_rgb_converter) | HSL to RGB conversion                         | ISC, by David Mark Clements                                            |
