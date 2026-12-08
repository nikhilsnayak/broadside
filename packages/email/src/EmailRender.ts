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
 * const html = await Effect.runPromise(EmailRender.render(Welcome, { name: "Ada" }))
 * ```
 *
 * @stability experimental
 * @since 0.1.0
 */
import { Cause, Data, Effect } from 'effect';
import { type Component, Renderer } from 'effect/ui';

import * as Email from './Email.ts';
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
export const render = <Name extends string, Props, Model, Msg, Events, R, RP = never>(
  component: Component.Members<Name, Props, Model, Msg, Events, R, Email.Elements, any>,
  props: Component.PropsInput<Props, never, RP>,
): Effect.Effect<string, RenderError, R | RP> =>
  Renderer.prerender(component, props, { budget: 'Infinity', elements: [Email.name] }).pipe(
    Effect.flatMap((rendered) =>
      rendered.failures.length > 0
        ? Effect.fail(new RenderError({ failures: rendered.failures }))
        : Effect.succeed(serializer.document(rendered.nodes, rendered.head)),
    ),
  );
