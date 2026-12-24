# `@broadside/pdf`

PDF documents for `effect/ui`: a PDF vocabulary, components and a renderer to the bytes of a PDF
file.

## Install

```sh
pnpm add @broadside/pdf effect
```

It needs the `effect` version its peer dependency names. The package is experimental, as `effect/ui`
is: while it is on 0.x, a breaking change bumps the minor version.

## A template

```ts
// Invoice.ts
import { Pdf } from '@broadside/pdf';
import { Table } from '@broadside/pdf/kit';
import { Schema } from 'effect';

export const Invoice = Pdf.template({
  name: 'Invoice',
  props: Schema.Struct({ number: Schema.Finite }),
}).make({
  view: (h) =>
    h.document.children(
      h.page.style({ padding: 40 }).children(
        h.text.style({ fontSize: 20, marginBottom: 12 }).children(`Invoice ${h.props.number}`),
        Table(h, {
          props: {
            columns: [{ header: 'Item' }, { header: 'Amount', width: 80, align: 'right' }],
            rows: [['Hosting', '$40.00']],
          },
        }),
      ),
    ),
});
```

## Modules

- `Pdf`: `Pdf.template`, `Pdf.H`, the elements on `h` (`document`, `page`, `view`, `text`, `link`,
  `image` and `imageBackground`), their props and styles, `Pdf.Host`, and `Pdf.vocabulary`, for a
  template that needs effect/ui's `Component.define`, such as one that runs a query
- `PdfRender`: `render`, from a template and its props to a PDF file, and `RenderError`
- `PdfAssets`: the `Assets` service images and fonts load through, which fetches `http:` and `https:` URLs by
  default, `layerPlatform` to read files and use the platform's `HttpClient`, `layerFonts` to load
  font files for a template's text, and `AssetError` with
  its reasons
- `@broadside/pdf/kit`: components called with the template's `h`:
  - `Table`: columns and rows, the header repeated on each page the table spans, and rows
    kept whole
  - `List`: bulleted or numbered items with a hanging indent, nestable
  - `PageNumber`: each page's number, repeated on every page
  - `Watermark`: a large, faint, rotated text behind or over every page

## Rendering to a file

```ts
import { writeFileSync } from 'node:fs';

import { PdfRender } from '@broadside/pdf';
import { Effect } from 'effect';

import { Invoice } from './Invoice.ts';

writeFileSync('invoice.pdf', await Effect.runPromise(PdfRender.render(Invoice, { number: 42 })));
```

## Fonts

Text is drawn in Helvetica, Times or Courier, which every PDF viewer has, or in your own TrueType,
OpenType and WOFF files:

```ts
import { readFileSync, writeFileSync } from 'node:fs';

import { Pdf, PdfAssets, PdfRender } from '@broadside/pdf';
import { Effect } from 'effect';

const Fonts = PdfAssets.layerFonts({
  Inter: {
    normal: {
      400: new Uint8Array(readFileSync('./Inter-Regular.ttf')),
      700: new Uint8Array(readFileSync('./Inter-Bold.ttf')),
    },
  },
});

const Letter = Pdf.template({ name: 'Letter' }).make({
  view: (h) =>
    h.document.children(
      h.page.children(h.text.style({ fontFamily: 'Inter', fontWeight: 'bold' }).children('Łódź')),
    ),
});

const program = Effect.gen(function* () {
  const letter = yield* PdfRender.render(Letter, {});
  writeFileSync('letter.pdf', letter);
}).pipe(Effect.provide(Fonts));
```

The fonts load each time `Fonts` is provided, so provide it once, around everything that renders.
A font can also be a URL, a `data:` URL, or a path with `PdfAssets.layerPlatform`. `fontFamily` takes
a list too, and each character uses the first family that has it. A PDF embeds only the characters
it draws. The standard fonts cover Western European languages, and the symbols `₡₦₨₩₪₫₭₮₱₲₴₵₸₹₺₼₽₾₿` are
built in. Any other character, such as `Ł` or an emoji, fails the render with
`PdfRender.CharacterError` unless a loaded font has it.

Load fonts for the languages your text is in. For text you can't predict, such as customers' names,
`missingCharacter` draws a replacement instead of failing:

```ts
PdfRender.render(Invoice, { number: 42 }, { missingCharacter: '?' });
```

## Hyphenation

Text is hyphenated in English. `hyphens: 'none'` keeps words whole in every text inside the element it
is set on, such as a page: `h.page.style({ hyphens: 'none' })`. A text's `hyphenationCallback` prop
splits its words your own way.

## Cloudflare Workers

`PdfRender.render` works in a Worker as it does elsewhere, with no setup:

```ts
import { PdfRender } from '@broadside/pdf';
import { Effect } from 'effect';

import { Invoice } from './Invoice.ts';

export default {
  fetch: async () =>
    new Response(await Effect.runPromise(PdfRender.render(Invoice, { number: 42 })), {
      headers: { 'content-type': 'application/pdf' },
    }),
};
```

Rendering is CPU work, so check your documents against your plan's CPU limit.

## Credits

`@broadside/pdf` is a port. Each ported module credits its source, and the full license texts are
in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

| Ported from                                                                    | What                                                | License                                                                              |
| ------------------------------------------------------------------------------ | --------------------------------------------------- | ------------------------------------------------------------------------------------ |
| [react-pdf](https://github.com/diegomura/react-pdf)                            | Elements, props, styles, layout, text and rendering | MIT, Copyright (c) 2017-present Diego Muracciole                                     |
| [pdfkit](https://github.com/foliojs/pdfkit)                                    | The PDF writer, fonts and image embedding           | MIT, Copyright (c) 2014 Devon Govett                                                 |
| [png-js](https://github.com/foliojs/png.js)                                    | PNG decoding                                        | MIT, Copyright (c) 2017 Devon Govett                                                 |
| [color-string](https://github.com/Qix-/color-string)                           | Color parsing                                       | MIT, Copyright (c) 2011 Heather Arthur                                               |
| [color-name](https://github.com/colorjs/color-name)                            | Named colors                                        | MIT, Copyright (c) 2015 Dmitry Ivanov                                                |
| [hsl-to-hex](https://github.com/davidmarkclements/hsl-to-hex)                  | HSL to RGB conversion                               | ISC in its readme, MIT in its package metadata, by David Mark Clements               |
| [hsl-to-rgb-for-reals](https://github.com/davidmarkclements/hsl_rgb_converter) | HSL to RGB conversion                               | ISC, by David Mark Clements                                                          |
| [hyphen](https://github.com/ytiurin/hyphen)                                    | American English hyphenation patterns               | ISC, Copyright (c) 2021 Yevhen Tiurin                                                |
| [hyph-utf8](https://www.hyphenation.org/tex)                                   | The patterns themselves                             | Free to copy with the notice kept, Copyright (C) 1990, 2004, 2005 Gerard D.C. Kuiken |
| [emoji-regex-xs](https://github.com/slevithan/emoji-regex-xs)                  | The emoji pattern                                   | MIT, Copyright (c) 2024 Steven Levithan                                              |
| [unicode-properties](https://github.com/devongovett/unicode-properties)        | The list of scripts                                 | MIT, Copyright 2018, by Devon Govett                                                 |
| [Noto fonts](https://github.com/notofonts)                                     | Currency symbols                                    | OFL 1.1, Copyright 2015 Google LLC                                                   |
| [Yoga](https://github.com/react/yoga)                                          | The flexbox engine and its loader, for Workers      | MIT, Copyright (c) Facebook, Inc. and its affiliates                                 |
| Adobe Core 14 AFM files                                                        | Standard font metrics                               | Free to use with the notice kept, Copyright (c) 1985-1997 Adobe Systems Incorporated |
