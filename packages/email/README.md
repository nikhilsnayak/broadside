# `effect-ui-email`

Email templates for `effect/ui`: an email vocabulary, head entries and a renderer to HTML and plain
text.

## Modules

- `Email`: `Email.component`, `Email.H`, the email-safe tags on `h` (`table`, `td`, `a`, `p`, `img` and
  more), `h.mso` for Outlook-only markup, and `Email.Host`
- `EmailHead`: head entries (`preview`, `font`, `meta`, `style`, `lang` and `dir`), and the fold that
  merges a template tree's entries into one `EmailHead`
- `EmailRender`: `render`, which renders a template with its props to the HTML document a mail
  client reads, and `plainText`, which renders it to the email's text part
- `effect-ui-email/kit`: email components, called with the template's `h`, such as `Body`,
  `Container`, `Section`, `Row`, `Column`, `Heading`, `Text`, `Hr`, `Img`, `Link`, `Button`,
  `CodeInline` and `Markdown`

## Previewing

Render a template to a file and open it in a browser:

```ts
import { writeFileSync } from 'node:fs';

import { Effect } from 'effect';
import { EmailRender } from 'effect-ui-email';

import { Welcome } from './Welcome.ts';

const props = { name: 'Ada' };
writeFileSync('welcome.html', await Effect.runPromise(EmailRender.render(Welcome, props)));
writeFileSync('welcome.txt', await Effect.runPromise(EmailRender.plainText(Welcome, props)));
```

## Credits

Parts of this package are ported from two MIT-licensed projects:

- [react-email](https://github.com/resend/react-email), Copyright 2024 Plus Five Five, Inc: the
  components, their props, defaults and output, and the `Font` and `Preview` behaviour behind
  `EmailHead.font` and `EmailHead.preview`.
- [Effect](https://github.com/Effect-TS/effect), Copyright (c) 2023 Effectful Technologies Inc: the head
  fold in `src/internal/headFold.ts`, from `effect/src/ui/internal/headFold.ts`, and the patterns of
  `effect/ui`'s `Html` and `HtmlHead`, which `Email` and `EmailHead` follow.
