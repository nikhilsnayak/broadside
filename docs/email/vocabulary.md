# Email vocabulary

Owns the tags on `h`, how elements take styles and classes, and which CSS a template can write.
Precedents: `Html` in `vendor/effect/packages/effect/src/ui/html/Html.ts`, and the `style` merge of
`OpenTui.ts` and `Native.ts` under `vendor/effect/packages/ui/`.

## Tags

`h` holds the tags email clients render reliably, and no others. `h.el(tag)` reaches any other tag.
`body` is the one document-level tag: the renderer writes `<html>` and `<head>`. Text is a core text
node and may go in any element.

`h.mso(...)` holds markup only Outlook on Windows shows. Its children are written inside
`<!--[if mso]>` and `<![endif]-->`, like any other markup: there's no raw HTML, so an attribute
without a value is written as `=""`, and a non-ASCII character as itself, not as an entity. HTML
comments don't nest, so an `h.mso` inside another, such as a `Button`'s spacing, writes only its
children.

## Styles

- `style` merges into the `style` attribute, as opentui's and native's `style` merge into earlier
  calls. A property set again keeps its place and takes the new value, as an object spread does;
  `undefined`, `null`, `false` and `""` remove it.
- The attribute is the only place a style lives, as with `Html`'s `style`. Declarations written with
  `attr("style", ...)` are merged with by property name, so a property `Style` leaves out can still
  be set.
- Declarations are written as React writes them, so output matches react-email: kebab-case names,
  and `px` after a number other than `0` unless React lists the property as unitless.
- `class` appends tokens and `id` sets the attribute, as in `Html`. Every other attribute goes
  through `attr`, untyped, because email HTML relies on legacy attributes such as `bgcolor`.

## Which CSS properties

`Style` accepts the properties Gmail supports, partly or fully, in caniemail.com's latest results,
with their longhands, plus `Webkit*`, `Moz*`, `ms*` and `mso*` keys. Gmail is the strictest widely
used client, so a property it drops is left out rather than offered and silently lost. A property is
added or removed only on caniemail's evidence. CSS variables are out: Gmail, Outlook and Yahoo don't
support them.
