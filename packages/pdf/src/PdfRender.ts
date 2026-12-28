/**
 * Renders a PDF template to the bytes of a PDF file.
 *
 * **Example** (Rendering a template)
 *
 * ```ts
 * import { Pdf, PdfRender } from "@broadside/pdf"
 * import { Effect, Schema } from "effect"
 *
 * const Invoice = Pdf.template({
 *   name: "Invoice",
 *   props: Schema.Struct({ number: Schema.Finite })
 * }).make({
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
import * as Cause from 'effect/Cause';
import * as Clock from 'effect/Clock';
import * as Data from 'effect/Data';
import * as Effect from 'effect/Effect';
import type { Component, View } from 'effect/ui';
import * as Renderer from 'effect/ui/Renderer';

import { outlineOf } from './internal/draw/documentOutline.ts';
import { drawPages } from './internal/draw/drawPages.ts';
import type { Info } from './internal/file/documentModel.ts';
import { write } from './internal/file/writeFile.ts';
import { makeFontLoader, type FontLoader } from './internal/font/fontLoader.ts';
import { hyphenator } from './internal/hyphenation/hyphenate.ts';
import { makeImageLoader, type ImageLoader } from './internal/image/imageLoader.ts';
import type { DynamicCall, Resolver } from './internal/layout/dynamicContent.ts';
import { loadEngine } from './internal/layout/engine.ts';
import { paginateDocument } from './internal/layout/page-breaks/paginate.ts';
import { preparePage } from './internal/layout/preparePage.ts';
import { nodesOf, phrasesOf, childNodes, readTree } from './internal/tree/readTree.ts';
import * as Pdf from './Pdf.ts';
import { AssetError } from './PdfAssets.ts';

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
 * A render with a character that no font can draw: not the text's
 * `fontFamily`, Helvetica or the built-in currency symbols. `text` is the
 * paragraph the character is in, and `message` names its word.
 *
 * @stability experimental
 * @category errors
 * @since 0.1.0
 */
export class CharacterError extends Data.TaggedError('CharacterError')<{
  readonly character: string;
  readonly text: string;
}> {
  override get message(): string {
    const code = (this.character.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0');
    const word = this.text.split(/\s/u).find((each) => each.includes(this.character));
    return `No font has "${this.character}" (U+${code}) in "${word ?? this.character}". Load one that does with PdfAssets.layerFonts and name it in fontFamily`;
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
  /**
   * Draws this text in place of a character that no font can draw, rather than
   * failing with `CharacterError`. A letter with its marks, or an emoji of
   * several characters, is replaced once. The render still fails when the
   * replacement is needed and no font can draw it. Unset by default.
   */
  readonly missingCharacter?: string | undefined;
}

function prerender<Name extends string, Props, Model, Msg, Events, R, RP = never>(
  component: Component.Members<Name, Props, Model, Msg, Events, R, Pdf.Elements, any>,
  props: Component.PropsInput<Props, never, RP>,
) {
  return Renderer.prerender(component, props, { budget: 'Infinity', elements: [Pdf.name] }).pipe(
    Effect.filterOrFail(
      (result) => result.failures.length === 0,
      (result) => new RenderError({ failures: result.failures }),
    ),
    Effect.map((result) => result.nodes),
  );
}

function resolver(images: ImageLoader, fonts: FontLoader): Resolver<RenderError | AssetError> {
  const renderDynamic = Effect.fnUntraced(function* (
    { dynamic, page }: DynamicCall,
    viewOf: (h: Pdf.H<never>, output: unknown) => View.Content<never>,
  ) {
    const output = yield* Effect.sync(() => dynamic.render(page));
    const template = Pdf.template({ name: 'Render' }).make({ view: (h) => viewOf(h, output) });
    const rendered = yield* prerender(template, {});
    const nodes = childNodes(rendered);
    yield* fonts.loadFor(nodes);

    return nodes;
  });
  return {
    nodes: Effect.fnUntraced(function* (call) {
      const nodes = yield* renderDynamic(call, (h, output) =>
        h.view.children(output as Pdf.NoTextInput<never>),
      );

      return yield* images.nodes(nodesOf(nodes, 'view', call.dynamic.parent), call.pageWidth);
    }),
    phrases: Effect.fnUntraced(function* (call) {
      const nodes = yield* renderDynamic(call, (h, output) =>
        h.text.children(output as View.Input<never>),
      );

      return yield* images.phrases(phrasesOf(nodes, 'text', call.dynamic.parent), call.pageWidth);
    }),
  };
}

/**
 * Ported from, with licenses in THIRD_PARTY_NOTICES.md:
 * - react-pdf: packages/renderer/src/index.js
 */
function infoOf(props: Pdf.DocumentProps, now: number): Info {
  return {
    Producer: props.producer ?? '@broadside/pdf',
    Creator: props.creator ?? '@broadside/pdf',
    // oxlint-disable-next-line effecttsgo/global-date -- `now` comes from the Clock
    CreationDate: props.creationDate ?? new Date(now),
    Title: props.title,
    Author: props.author,
    Subject: props.subject,
    Keywords: props.keywords,
    ModificationDate: props.modificationDate,
  };
}

/**
 * Renders a template with its props to a PDF file.
 *
 * **Details**
 *
 * The template's root is one `document` whose children are `page`s. Pages,
 * views and links hold `view`s, `text`s, `link`s and `image`s, and a `text`
 * holds strings, `text`s, `link`s and `image`s. Pages are laid out with flexbox, and
 * content that doesn't fit continues on new pages.
 * A `render` prop's output is rendered as the template is, and a failure
 * there fails the render with `RenderError` too.
 *
 * The render is asynchronous and waits for the whole template: provided
 * Layers, queries and `Component.lazy` children. If any instance fails, the
 * render fails with `RenderError`. A template that needs services lists them
 * in `R`.
 *
 * Images load through `PdfAssets.Assets`, once per request in a render: its
 * URL, method, headers, body and credentials. A `Uint8Array` used for several
 * images is written to the file once. An image that can't be loaded or decoded,
 * or isn't a PNG or JPEG, fails the render with `PdfAssets.AssetError`
 * rather than drawing nothing. So does a font file with damage that shows
 * only once its glyphs are drawn.
 *
 * The standard fonts cover Western European languages, and the symbols
 * `₡₦₨₩₪₫₭₮₱₲₴₵₸₹₺₼₽₾₿` are built in. Any other character, such as `Ł` or an
 * emoji, fails the render with `CharacterError` unless `PdfAssets.layerFonts`
 * loads a font for it, or the `missingCharacter` option says what to draw
 * instead. A letter stored apart from its accent is drawn as one character
 * when a font has only that. Invisible characters, such as a zero-width
 * space, draw nothing.
 *
 * **Gotchas**
 *
 * A template that doesn't have that shape, a length that doesn't parse, such
 * as `width: "wide"`, a percentage border width, a `matrix()` transform with
 * fewer than six values, a font family that is neither a standard one nor
 * loaded with `PdfAssets.layerFonts`, a `hyphenationCallback` or `render`
 * that throws, an image, image background or link without a `src`, a fixed
 * element with `break`, `wrap` or `minPresenceAhead`, an element
 * with both `render` and children, or a bookmark without a title or with
 * `fit` and a position is a defect: the render dies.
 *
 * @stability experimental
 * @category constructors
 * @since 0.1.0
 */
export const render = Effect.fn('PdfRender.render')(
  function* <Name extends string, Props, Model, Msg, Events, R, RP = never>(
    component: Component.Members<Name, Props, Model, Msg, Events, R, Pdf.Elements, any>,
    props: Component.PropsInput<Props, never, RP>,
    options?: Options,
  ): Effect.fn.Return<Uint8Array<ArrayBuffer>, RenderError | AssetError | CharacterError, R | RP> {
    const nodes = yield* prerender(component, props);
    const images = yield* makeImageLoader;
    const fonts = yield* makeFontLoader;
    const missingCharacter = options?.missingCharacter;
    yield* fonts.loadFor(
      missingCharacter === undefined ? nodes : [...nodes, { _tag: 'Text', text: missingCharacter }],
    );
    const document = yield* images.tree(readTree(nodes));
    const engine = yield* loadEngine;
    const scope = { hyphenate: hyphenator(), fontStack: fonts.stack, missingCharacter };
    const now = yield* Clock.currentTimeMillis;
    const laid = yield* paginateDocument(
      resolver(images, fonts),
      document.pages.map((page) => preparePage(engine, scope, page)),
    );
    const { props: documentProps } = document;
    return yield* write(
      {
        info: infoOf(documentProps, now),
        lang: documentProps.language,
        pageLayout: documentProps.pageLayout,
        pageMode: documentProps.pageMode,
        pages: drawPages(laid),
        outline: outlineOf(laid),
      },
      { compress: options?.compress ?? true },
    );
  },
  Effect.catchDefect((defect) =>
    defect instanceof AssetError || defect instanceof CharacterError
      ? Effect.fail(defect)
      : Effect.die(defect),
  ),
);
