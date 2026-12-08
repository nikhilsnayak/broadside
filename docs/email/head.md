# Email head

Owns the head entries a template returns and how a template tree's entries fold into one head.
Precedent: `HtmlHead` in `vendor/effect/packages/effect/src/ui/html/HtmlHead.ts`. The fold is
effect's own; `HtmlHead` keeps it internal, so the library carries a copy.

## Merging

The head merges as `HtmlHead`'s does: a descendant overrides its ancestors, siblings that disagree on
a single slot leave it unset and report a conflict, and a `reduce` above them can settle it. The
title, the preview, `lang` and `dir` are single slots. A meta tag is one per key, name or property; a
style one per key or CSS; a font one per family, style and weight. Entries are compared by value.

## Preview and title

The preview is react-email's `Preview`: cut to 200 characters, and the title when no title is set
and `useTitleTag` is on, which it is by default. An email has one `<title>`. react-email writes a
second when an email has both a title and a preview; here the title wins.

## Fonts

A font takes react-email's `Font` props and defaults, and renders as `Font` does: an `@font-face`
rule, and every element set to the family followed by its fallbacks. Outlook, which ignores web
fonts, uses the first fallback.

## Defaults

`lang` is `en` and `dir` is `ltr` unless an entry sets them, as react-email's `Html` defaults. The
`Content-Type` and `x-apple-disable-message-reformatting` meta tags are always written, as
react-email's `Head` writes them, so they aren't entries.
