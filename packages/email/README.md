# `@broadside/email`

Email templates for `effect/ui`: an email vocabulary, head entries and a renderer to HTML and plain
text.

## Install

```sh
pnpm add @broadside/email effect
```

It needs the `effect` version its peer dependency names. The package is experimental, as `effect/ui`
is: while it is on 0.x, a breaking change bumps the minor version.

## Modules

- `Email`: `Email.component`, `Email.H`, the email-safe tags on `h` (`table`, `td`, `a`, `p`, `img` and
  more), `h.mso` for Outlook-only markup, and `Email.Host`
- `EmailHead`: head entries (`preview`, `font`, `meta`, `style`, `lang` and `dir`), and the fold that
  merges a template tree's entries into one `EmailHead`
- `EmailRender`: `render`, which renders a template with its props to the HTML document a mail
  client reads, and `plainText`, which renders it to the email's text part
- `@broadside/email/kit`: email components, called with the template's `h`, such as `Body`,
  `Container`, `Section`, `Row`, `Column`, `Heading`, `Text`, `Hr`, `Img`, `Link`, `Button`,
  `CodeInline` and `Markdown`

## Previewing

Render a template to a file and open it in a browser:

```ts
import { writeFileSync } from 'node:fs';

import { EmailRender } from '@broadside/email';
import { Effect } from 'effect';

import { Welcome } from './Welcome.ts';

const props = { name: 'Ada' };
writeFileSync('welcome.html', await Effect.runPromise(EmailRender.render(Welcome, props)));
writeFileSync('welcome.txt', await Effect.runPromise(EmailRender.plainText(Welcome, props)));
```

## Credits

`@broadside/email` is a port. Each ported module credits its source, and the full license text is
in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

| Ported from                                          | What                                                                                 | License                                  |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------- |
| [react-email](https://github.com/resend/react-email) | Components, their props, defaults and rendered output, and the plain-text conversion | MIT, Copyright 2024 Plus Five Five, Inc. |
