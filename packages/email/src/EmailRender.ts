/**
 * Renders an email template to the HTML a mail client reads: the XHTML
 * doctype, `<html>`, the `<head>` folded from the template tree's
 * `EmailHead` entries, and the template's `<body>`.
 *
 * **Example** (Rendering a template)
 *
 * ```ts
 * import { Email, EmailHead, EmailRender } from "effect-ui-email"
 * import { Effect, Schema } from "effect"
 *
 * const Welcome = Email.component({
 *   name: "Welcome",
 *   props: Schema.Struct({ name: Schema.String }),
 *   model: Schema.Struct({}),
 *   message: Schema.Never
 * }).make({
 *   init: () => ({}),
 *   update: {},
 *   head: ({ props }) => [EmailHead.preview(`Welcome, ${props.name}`)],
 *   view: (h) => h.body(h.p(`Hi ${h.props.name}`))
 * })
 *
 * const html = Effect.runSync(EmailRender.render(Welcome, { name: "Ada" }))
 * ```
 *
 * @stability experimental
 * @since 0.1.0
 */
import { Effect } from 'effect';
import { type Component, Renderer } from 'effect/ui';

import * as Email from './Email.ts';
import * as serializer from './internal/serializer.ts';

/**
 * Renders a template with its props to an HTML document.
 *
 * **Details**
 *
 * The output is what react-email renders for the same email, without React's
 * comment markers, such as `<!--$-->`. A `<body>` at the root is the
 * document's body; any other root is put in a `<body>`. The preview's hidden
 * text is the body's first child.
 *
 * A URL attribute, such as `href` or `src`, holding a `javascript:` or
 * `vbscript:` URL is left out, as `Html` does. Attributes React leaves out are
 * left out too: an invalid name, an `on*` event handler, an empty `src`, and
 * an empty `href` outside `<a>`.
 *
 * @stability experimental
 * @category constructors
 * @since 0.1.0
 */
export const render = <Name extends string, Props, Model, Msg, Events, R, RP = never>(
  component: Component.Members<Name, Props, Model, Msg, Events, R, Email.Elements, any>,
  props: Component.PropsInput<Props, never, RP>,
): Effect.Effect<string, never, R | RP> =>
  Renderer.prerender(component, props, { budget: 0, elements: [Email.name] }).pipe(
    Effect.map((rendered) => serializer.document(rendered.nodes, rendered.head)),
  );
