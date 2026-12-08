/**
 * Renders a PDF template to the bytes of a PDF file.
 *
 * **Example** (Rendering a template)
 *
 * ```ts
 * import { Pdf, PdfRender } from "@broadside/pdf"
 * import { Effect, Schema } from "effect"
 *
 * const Invoice = Pdf.component({
 *   name: "Invoice",
 *   props: Schema.Struct({ number: Schema.Number }),
 *   model: Schema.Struct({}),
 *   message: Schema.Never
 * }).make({
 *   init: () => ({}),
 *   update: {},
 *   view: (h) =>
 *     h.document
 *       .props({ title: `Invoice ${h.props.number}` })
 *       .children(h.page.style({ padding: 40 }).children(h.view.style({ height: 120 })))
 * })
 *
 * const bytes = await Effect.runPromise(PdfRender.render(Invoice, { number: 42 }))
 * ```
 *
 * @stability experimental
 * @since 0.1.0
 */
import { Cause, Clock, Data, Effect } from 'effect';
import { type Component, Renderer } from 'effect/ui';

import { drawPages } from './internal/draw.ts';
import { layoutPage, yoga } from './internal/layout.ts';
import type { Node, Page } from './internal/layout.ts';
import { write } from './internal/writer.ts';
import * as Pdf from './Pdf.ts';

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
 * Options for `render`.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export interface Options {
  /**
   * Compresses the content streams. On by default.
   */
  readonly compress?: boolean | undefined;
}

type Element = Extract<Renderer.ServerNode, { readonly _tag: 'Element' }>;

const elements = (nodes: ReadonlyArray<Renderer.ServerNode>): ReadonlyArray<Element> =>
  nodes.flatMap((node) => {
    switch (node._tag) {
      case 'Element':
        return [node];
      case 'Range':
        return elements(node.children);
      case 'Text':
        throw new Error('Text must be inside a text element');
    }
  });

const expect = (tag: string, node: Element, parent: string) => {
  if (node.tag !== tag) {
    throw new Error(`A ${parent} holds ${tag} elements, not ${node.tag}`);
  }
  return node;
};

const view = (node: Element): Node => ({
  style: node.props['style'] as Pdf.Style | undefined,
  children: elements(node.children).map((child) => view(expect('view', child, 'view'))),
});

const page = (node: Element): Page => ({
  props: node.props as Pdf.PageProps,
  style: node.props['style'] as Pdf.Style | undefined,
  children: elements(node.children).map((child) => view(expect('view', child, 'page'))),
});

const root = (nodes: ReadonlyArray<Renderer.ServerNode>) => {
  const [document, ...rest] = elements(nodes);
  if (document === undefined || rest.length > 0 || document.tag !== 'document') {
    throw new Error('A PDF template renders one document element');
  }
  return {
    props: document.props as Pdf.DocumentProps,
    pages: elements(document.children).map((child) => page(expect('page', child, 'document'))),
  };
};

/**
 * Renders a template with its props to a PDF file.
 *
 * **Details**
 *
 * The template's root is one `document` whose children are `page`s, and a
 * page's children are `view`s. Pages are laid out with flexbox, and each
 * keeps its size: content that doesn't fit isn't moved to another page.
 *
 * The render is asynchronous and waits for the whole template: provided
 * Layers, queries and `Component.lazy` children. If any instance fails, the
 * render fails with `RenderError`. A template that needs services lists them
 * in `R`.
 *
 * **Gotchas**
 *
 * A template that isn't a `document` of `page`s of `view`s, a length that
 * doesn't parse, such as `width: "wide"`, or a percentage border width is a
 * defect: the render dies.
 *
 * @stability experimental
 * @category constructors
 * @since 0.1.0
 */
export const render = <Name extends string, Props, Model, Msg, Events, R, RP = never>(
  component: Component.Members<Name, Props, Model, Msg, Events, R, Pdf.Elements, any>,
  props: Component.PropsInput<Props, never, RP>,
  options?: Options,
): Effect.Effect<Uint8Array, RenderError, R | RP> =>
  Effect.gen(function* () {
    const rendered = yield* Renderer.prerender(component, props, {
      budget: 'Infinity',
      elements: [Pdf.name],
    });
    if (rendered.failures.length > 0) {
      return yield* new RenderError({ failures: rendered.failures });
    }
    const document = root(rendered.nodes);
    const engine = yield* yoga;
    const now = yield* Clock.currentTimeMillis;
    const { props: info } = document;
    return yield* write(
      {
        info: {
          Producer: info.producer ?? '@broadside/pdf',
          Creator: info.creator ?? '@broadside/pdf',
          CreationDate: info.creationDate ?? new Date(now),
          Title: info.title,
          Author: info.author,
          Subject: info.subject,
          Keywords: info.keywords,
          ModificationDate: info.modificationDate,
        },
        lang: info.language,
        pageLayout: info.pageLayout,
        pageMode: info.pageMode,
        pages: drawPages(document.pages.map((page) => layoutPage(engine, page))),
      },
      { compress: options?.compress ?? true },
    );
  });
