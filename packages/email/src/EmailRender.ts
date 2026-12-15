/**
 * Renders an email template to the HTML a mail client reads: the XHTML
 * doctype, `<html>`, the `<head>` folded from the template tree's
 * `EmailHead` entries, and the template's `<body>`. Or to plain text, for
 * the email's text part, or to both from one render.
 *
 * **Example** (Rendering a template)
 *
 * ```ts
 * import { Email, EmailHead, EmailRender } from "@broadside/email"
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
 * const html = await Effect.runPromise(EmailRender.render(Welcome, { name: "Ada" }))
 * ```
 *
 * @stability experimental
 * @since 0.1.0
 */
import * as Cause from 'effect/Cause';
import * as Data from 'effect/Data';
import * as Effect from 'effect/Effect';
import type { Component } from 'effect/ui';
import * as Renderer from 'effect/ui/Renderer';

import * as Email from './Email.ts';
import { plainText as toPlainText } from './internal/plainText.ts';
import * as serializer from './internal/serializer.ts';

/**
 * A render where an instance failed: its view, its `init` or a Layer it
 * provides. `failures` lists each, and `message` names each with its cause.
 *
 * @stability experimental
 * @category errors
 * @since 0.1.0
 */
export class RenderError extends Data.TaggedError('RenderError')<{
  readonly failures: ReadonlyArray<Renderer.ServerFailure>;
}> {
  override get message(): string {
    return this.failures
      .map((failure) => `${failure.path} failed in ${failure.in}: ${Cause.pretty(failure.cause)}`)
      .join('\n');
  }
}

/**
 * Renders a template with its props to an HTML document.
 *
 * **Details**
 *
 * The document has the XHTML Transitional doctype. A `<body>` at the root
 * is the document's body; any other root is put in a `<body>`. The preview's
 * hidden text is the body's first child.
 *
 * Some attributes are left out: a URL attribute, such as `href` or `src`,
 * holding a `javascript:` or `vbscript:` URL, an invalid name, an `on*` event
 * handler, an empty `src`, and an empty `href` outside `<a>`.
 *
 * The render is asynchronous and waits for the whole template: provided
 * Layers, queries and `Component.lazy` children. If any instance fails, the
 * render fails with `RenderError` rather than writing a fallback. A template
 * that needs services lists them in `R`.
 *
 * **Gotchas**
 *
 * A Layer, query or lazy import that never settles keeps the render waiting.
 * Bound it with `Effect.timeout` where that can happen.
 *
 * A `Component.lazy` child whose module fails to load renders its fallback,
 * and nothing reports it. A provided Layer whose failure `onFailure` handles,
 * or one kept off the server with `{ server: false }`, renders its feature
 * children's fallback, as the template asked.
 *
 * @stability experimental
 * @category constructors
 * @since 0.1.0
 */
export const render = Effect.fnUntraced(function* <
  Name extends string,
  Props,
  Model,
  Msg,
  Events,
  R,
  RP = never,
>(
  component: Component.Members<Name, Props, Model, Msg, Events, R, Email.Elements, any>,
  props: Component.PropsInput<Props, never, RP>,
): Effect.fn.Return<string, RenderError, R | RP> {
  const rendered = yield* prerender(component, props);
  return serializer.document(rendered.nodes, rendered.head);
});

/**
 * Renders a template with its props to plain text, for the text part of an
 * email.
 *
 * **Details**
 *
 * The text is the template's words, with whitespace collapsed as a mail
 * client does:
 *
 * - Paragraphs, headings, lists, tables and block quotes are a blank line
 *   apart, with two blank lines before an `h1`, `h2` or `h3`. Headings are
 *   in capitals. Each table cell starts a line.
 * - `div`, `section`, `article`, `aside`, `header`, `footer`, `main`, `nav`
 *   and `form` have one line break before and after.
 * - A list item starts with ` * `, or with its number in an ordered list.
 *   A block quote's lines start with `> `.
 * - A link is its text, then its URL unless the URL is the text. A
 *   `mailto:` URL is written without `mailto:`, and a URL that starts with
 *   `#` is left out.
 * - `<hr>` is 40 dashes, and `<br>` a line break. Whitespace in `<pre>` is
 *   kept.
 * - Images, Outlook-only markup from `h.mso`, and any element with
 *   `data-skip-in-text="true"` are left out, as is the head, preview
 *   included.
 *
 * The render waits and fails as `render` does.
 *
 * **Example** (The text part of an email)
 *
 * ```ts
 * import { Email, EmailRender } from "@broadside/email"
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
 *   view: (h) => h.body(h.p(`Hi ${h.props.name}`))
 * })
 *
 * const text = await Effect.runPromise(EmailRender.plainText(Welcome, { name: "Ada" }))
 * // "Hi Ada"
 * ```
 *
 * @stability experimental
 * @category constructors
 * @since 0.1.0
 */
export const plainText = Effect.fnUntraced(function* <
  Name extends string,
  Props,
  Model,
  Msg,
  Events,
  R,
  RP = never,
>(
  component: Component.Members<Name, Props, Model, Msg, Events, R, Email.Elements, any>,
  props: Component.PropsInput<Props, never, RP>,
): Effect.fn.Return<string, RenderError, R | RP> {
  const rendered = yield* prerender(component, props);
  return toPlainText(rendered.nodes);
});

/**
 * Renders a template with its props once, to both parts of a multipart
 * email: the HTML document and its plain text.
 *
 * **Details**
 *
 * `html` is what `render` returns and `text` what `plainText` returns, from
 * one render of the template, so `init`, Layers and queries run once. The
 * render waits and fails as `render` does.
 *
 * **Example** (Both parts of an email)
 *
 * ```ts
 * import { Email, EmailRender } from "@broadside/email"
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
 *   view: (h) => h.body(h.p(`Hi ${h.props.name}`))
 * })
 *
 * const { html, text } = await Effect.runPromise(
 *   EmailRender.renderParts(Welcome, { name: "Ada" })
 * )
 * ```
 *
 * @stability experimental
 * @category constructors
 * @since 0.1.0
 */
export const renderParts = Effect.fnUntraced(function* <
  Name extends string,
  Props,
  Model,
  Msg,
  Events,
  R,
  RP = never,
>(
  component: Component.Members<Name, Props, Model, Msg, Events, R, Email.Elements, any>,
  props: Component.PropsInput<Props, never, RP>,
): Effect.fn.Return<{ readonly html: string; readonly text: string }, RenderError, R | RP> {
  const rendered = yield* prerender(component, props);
  return {
    html: serializer.document(rendered.nodes, rendered.head),
    text: toPlainText(rendered.nodes),
  };
});

const prerender = <Name extends string, Props, Model, Msg, Events, R, RP>(
  component: Component.Members<Name, Props, Model, Msg, Events, R, Email.Elements, any>,
  props: Component.PropsInput<Props, never, RP>,
) =>
  Renderer.prerender(component, props, { budget: 'Infinity', elements: [Email.name] }).pipe(
    Effect.filterOrFail(
      (rendered) => rendered.failures.length === 0,
      (rendered) => new RenderError({ failures: rendered.failures }),
    ),
  );
