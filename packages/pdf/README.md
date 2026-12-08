# `@broadside/pdf`

PDF documents for `effect/ui`: a PDF vocabulary and a renderer to the bytes of a PDF file. It isn't
published yet.

## Modules

- `Pdf`: `Pdf.component`, `Pdf.H`, `document`, `page` and `view` on `h`, their props and styles, and
  `Pdf.Host`
- `PdfRender`: `render`, from a template and its props to a PDF file, and `RenderError`

## Credits

The elements, their props, styles, layout and rendering are ported from
[react-pdf](https://github.com/diegomura/react-pdf), MIT License, Copyright (c) 2017-present Diego
Muracciole. The PDF writer is ported from [pdfkit](https://github.com/foliojs/pdfkit), MIT License,
Copyright (c) 2014 Devon Govett. Each ported module credits its source. The full license texts of react-pdf and
pdfkit are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
