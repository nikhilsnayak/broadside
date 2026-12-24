/**
 * The email element vocabulary for `effect/ui`: email-safe HTML tags on `h`,
 * inline styles that merge, and `h.mso` for Outlook-only markup.
 *
 * Define an email template with `Email.template`, and type reusable view
 * functions with `Email.H<Msg>`.
 *
 * **Example** (A template)
 *
 * ```ts
 * import { Email } from "@broadside/email"
 * import { Schema } from "effect"
 *
 * export const Welcome = Email.template({
 *   name: "Welcome",
 *   props: Schema.Struct({ name: Schema.String })
 * }).make({
 *   view: (h) => h.body(h.p.style({ fontSize: 14 }).children(`Hi ${h.props.name}`))
 * })
 * ```
 *
 * @stability experimental
 * @since 0.1.0
 */
import * as Context from 'effect/Context';
import * as Schema from 'effect/Schema';
import type * as Command from 'effect/ui/Command';
import * as Component from 'effect/ui/Component';
import * as View from 'effect/ui/View';

import * as EmailHead from './EmailHead.ts';
import type { CssProperty } from './internal/cssProperty.ts';
import { merge } from './internal/style.ts';

/**
 * The email host marker. An email is rendered, never mounted, so the marker
 * has no operations.
 *
 * @stability experimental
 * @category services
 * @since 0.1.0
 */
export class Host extends Context.Service<Host, Record<never, never>>()(
  '@broadside/email/Email/Host',
) {}

/**
 * An inline CSS value. A number is a length in pixels, except for unitless
 * properties such as `lineHeight` and `fontWeight`. `false`, `null` and `""`
 * omit the declaration.
 *
 * @stability experimental
 * @category attributes
 * @since 0.1.0
 */
export type StyleValue = string | number | false | null | undefined;

/**
 * Inline styles: the camelCase CSS properties Gmail supports, as caniemail.com
 * reports them, vendor-prefixed properties such as `WebkitTextSizeAdjust`,
 * and Outlook's `mso*` properties such as `msoPaddingAlt`.
 *
 * **Gotchas**
 *
 * A property Gmail drops, such as `position` or `textShadow`, isn't here.
 * Set it with `attr("style", ...)` when another client should still see it.
 *
 * @stability experimental
 * @category attributes
 * @since 0.1.0
 */
export type Style = { readonly [K in CssProperty]?: StyleValue } & {
  readonly [
    K in
      | `Webkit${Capitalize<string>}`
      | `Moz${Capitalize<string>}`
      | `ms${Capitalize<string>}`
      | `mso${Capitalize<string>}`
  ]?: StyleValue;
};

/**
 * One class token for `class`: a class string, or `false`, `null` or
 * `undefined` for a class that is left out.
 *
 * @stability experimental
 * @category attributes
 * @since 0.1.0
 */
export type ClassToken = string | false | null | undefined;

function joinClassTokens(tokens: ReadonlyArray<ClassToken>): string {
  return tokens.filter((token): token is string => Boolean(token)).join(' ');
}

function mergeStyle<B extends View.ElementBuilder<any, any, any, any>>(
  builder: B,
  style: Style,
): B {
  const current = builder.elementAttrs.style;
  const next = merge(current, style);
  return next === current ? builder : builder.attr('style', next);
}

/**
 * A builder without children, such as `h.img` or `h.hr`. Extends the core
 * builder with `id`, `style` and `class`. `Element` adds children.
 *
 * **Details**
 *
 * Every method returns a copy. A builder is itself a valid child or view, so
 * `h.hr` needs no terminal call.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export class VoidElement<
  out Msg,
  out R = never,
  out Tag extends string = string,
> extends View.ElementBuilder<Msg, R, Record<never, never>, unknown, Tag> {
  /**
   * Phantom: keeps the email methods through `View.WithRequirements`.
   *
   * @since 0.1.0
   */
  declare readonly '~With'?: VoidElement<Msg, R | this['~Add'], Tag>;
  /**
   * Sets the `id` attribute.
   *
   * @since 0.1.0
   */
  id(id: string): this {
    return this.attr('id', id);
  }
  /**
   * Merges inline styles into the `style` attribute.
   *
   * **Details**
   *
   * The attribute holds the declarations: camelCase names become kebab-case,
   * and a number other
   * than `0` gets `px` unless the property is unitless, such as `lineHeight`.
   * A property set again keeps its place and takes the new value, as an object
   * spread does. `undefined`, `null`, `false` and `""` remove it.
   *
   * Declarations already in the attribute, from `attr("style", ...)`, are kept
   * and merged by property name.
   *
   * @since 0.1.0
   */
  style(style: Style): this {
    return mergeStyle(this, style);
  }
  /**
   * Appends class tokens to the `class` attribute, skipping `false`, `null`,
   * `undefined` and `""`.
   *
   * @since 0.1.0
   */
  class(...tokens: ReadonlyArray<ClassToken>): this {
    const added = joinClassTokens(tokens);
    const current = this.elementAttrs.class;
    return this.attr(
      'class',
      current && added ? `${current} ${added}` : current || added || undefined,
    );
  }
}

/**
 * A builder that takes children, such as `h.td` or `h.a`.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export class Element<out Msg, out R = never, out Tag extends string = string> extends VoidElement<
  Msg,
  R,
  Tag
> {
  /**
   * Phantom: keeps `children` through `View.WithRequirements`.
   *
   * @since 0.1.0
   */
  declare readonly '~With'?: Element<Msg, R | this['~Add'], Tag>;
  /**
   * Adds children after the ones the builder holds, and returns the builder:
   * nodes, builders, text, arrays to flatten, and holes (`false`, `null`,
   * `undefined`).
   *
   * @since 0.1.0
   */
  children<This, const C extends ReadonlyArray<View.Input<Msg, unknown>>>(
    this: This,
    ...inputs: C
  ): View.WithRequirements<This, View.Requirements<C[number]>>;
  children(...inputs: ReadonlyArray<View.Input<Msg, unknown>>): unknown {
    return View.withContent(this, inputs);
  }
}

/**
 * The tags that take children. `body` is the one document-level tag: the
 * renderer writes `<html>` and `<head>` around it.
 *
 * @stability experimental
 * @category vocabulary
 * @since 0.1.0
 */
export const containerTags = [
  'a',
  'b',
  'blockquote',
  'body',
  'center',
  'code',
  'del',
  'div',
  'em',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'i',
  'li',
  'ol',
  'p',
  'pre',
  's',
  'span',
  'strong',
  'table',
  'tbody',
  'td',
  'th',
  'thead',
  'tr',
  'u',
  'ul',
] as const;

/**
 * The tags that take no children.
 *
 * @stability experimental
 * @category vocabulary
 * @since 0.1.0
 */
export const voidTags = ['br', 'hr', 'img'] as const;

/**
 * A tag that takes children.
 *
 * @stability experimental
 * @category vocabulary
 * @since 0.1.0
 */
export type ContainerTag = (typeof containerTags)[number];

/**
 * A tag that takes no children.
 *
 * @stability experimental
 * @category vocabulary
 * @since 0.1.0
 */
export type VoidTag = (typeof voidTags)[number];

/**
 * The element names the vocabulary adds to `h`, bound to a component's
 * message type.
 *
 * **Details**
 *
 * `h.mso(...)` holds markup only Outlook shows: its children are written
 * inside `<!--[if mso]>` and `<![endif]-->`. Any other tag is `h.el(tag)`.
 *
 * @stability experimental
 * @category vocabulary
 * @since 0.1.0
 */
export type Tags<Msg> = {
  readonly [K in ContainerTag]: View.Shorthand<Element<Msg, never, K>>;
} & {
  readonly [K in VoidTag]: VoidElement<Msg, never, K>;
} & {
  readonly mso: View.Shorthand<
    View.ContainerBuilder<Msg, never, Record<never, never>, unknown, 'mso'>
  >;
};

/**
 * The type-level email vocabulary.
 *
 * @stability experimental
 * @category vocabulary
 * @since 0.1.0
 */
export interface Elements extends View.Elements {
  readonly Tags: Tags<this['Msg']>;
  readonly Host: Host;
  readonly Head: EmailHead.Entry;
  readonly HeadValue: EmailHead.EmailHead;
}

/**
 * The view helper for reusable view functions, without a component
 * definition: `<M>(h: Email.H<M>, ...)`.
 *
 * @stability experimental
 * @category utility types
 * @since 0.1.0
 */
export type H<Msg> = View.WithTags<Msg, unknown, Elements>;

/**
 * Phantom: carries `Elements` on the module, so the module namespace is a
 * `View.Vocabulary<Elements>`. It's `undefined` at runtime.
 *
 * @stability experimental
 * @category vocabulary
 * @since 0.1.0
 */
export const Elements: Elements | undefined = undefined;

/**
 * The vocabulary's name.
 *
 * @stability experimental
 * @category vocabulary
 * @since 0.1.0
 */
export const name = 'email';

function makeTags(): Readonly<Record<string, View.ElementBuilder<unknown>>> {
  const out: Record<string, View.ElementBuilder<unknown>> = {};
  for (const tag of containerTags) {
    out[tag] = View.shorthand(new Element(tag));
  }
  for (const tag of voidTags) {
    out[tag] = new VoidElement(tag);
  }
  out.mso = View.shorthand(new View.ContainerBuilder('mso'));
  return out;
}

/**
 * The root element builders installed on `h`, one per tag.
 *
 * @stability experimental
 * @category vocabulary
 * @since 0.1.0
 */
export const tags: Readonly<Record<string, View.ElementBuilder<unknown>>> = makeTags();

/**
 * The vocabulary alone: its name, its tags and how it folds its head. Pass it
 * to effect/ui's `Component.define` for an email that `Email.template` can't
 * write, such as one that runs a query.
 *
 * **Example** (An email that loads its user)
 *
 * ```ts
 * import { Email } from "@broadside/email"
 * import { Schema } from "effect"
 * import { AsyncResult } from "effect/reactivity"
 * import { Component, Query } from "effect/ui"
 *
 * class GetUser extends Query.Service<GetUser>()("User/GetUser", {
 *   args: { id: Schema.String },
 *   success: Schema.Struct({ name: Schema.String }),
 *   error: Schema.Never,
 *   staleTime: "1 minute"
 * }) {}
 *
 * export const Welcome = Component.define({
 *   name: "Welcome",
 *   props: Schema.Struct({ id: Schema.String }),
 *   model: Schema.Null,
 *   message: Schema.Never,
 *   queries: { user: { query: GetUser, args: ({ props }) => ({ id: props.id }) } },
 *   elements: Email.vocabulary
 * }).make({
 *   init: () => null,
 *   update: {},
 *   view: (h) =>
 *     h.body(h.p(AsyncResult.isSuccess(h.queries.user) ? `Hi ${h.queries.user.value.name}` : "Hi"))
 * })
 * ```
 *
 * @stability experimental
 * @category vocabulary
 * @since 0.1.0
 */
export const vocabulary: View.Vocabulary<Elements> = { name, tags, head: EmailHead.head };

/**
 * What `template` returns: a template's name and props, finished by `make`.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export interface Definition<Name extends string, Props> {
  /** Finishes the template. */
  readonly make: <UV extends View.Content<never, any>>(options: {
    /** The head entries, from the props, such as `EmailHead.preview`. */
    readonly head?:
      | (($: { readonly props: Props }) => ReadonlyArray<View.HeadEntry<Elements>>)
      | undefined;
    /** What the template renders. Its props are `h.props`. */
    readonly view: (h: View.WithTags<never, Props, Elements>) => UV;
  }) => Component.Component<
    Name,
    Props,
    {},
    never,
    never,
    Exclude<View.Requirements<UV>, Command.FrameworkService>,
    Elements
  >;
}

/**
 * Defines a stateless email template: its name and props, then its view in
 * `make`, as effect/ui's `Component.define` does.
 *
 * **When to use**
 *
 * Use it for a template that needs only its props, and a plain function of `h`
 * for a piece of its view. A template that runs queries, has slots, reads
 * shared state, or handles a child's events or a Layer's failure is written
 * with effect/ui's `Component.define`, given `Email.vocabulary`.
 *
 * **Details**
 *
 * `make` returns an effect/ui component with an empty Model and no messages, so
 * it renders, nests, loads lazily and takes provided Layers as any component
 * does. The services its children need are the template's too.
 *
 * A template has no message for `Component.provide`'s `onFailure`, so a Layer
 * that can fail is provided through `Layer.orDie`: its failure then fails the
 * render with `RenderError`.
 *
 * **Example** (A welcome email)
 *
 * ```ts
 * import { Email, EmailHead } from "@broadside/email"
 * import { Schema } from "effect"
 *
 * export const Welcome = Email.template({
 *   name: "Welcome",
 *   props: Schema.Struct({ name: Schema.String })
 * }).make({
 *   head: ({ props }) => [EmailHead.preview(`Welcome, ${props.name}`)],
 *   view: (h) => h.body(h.p(`Hi ${h.props.name}`))
 * })
 * ```
 *
 * @stability experimental
 * @category constructors
 * @since 0.1.0
 */
export function template<const Name extends string, Props = {}>({
  name,
  props,
}: {
  /** Names the template in a `RenderError`. */
  readonly name: Name;
  /** The Schema of the props. None by default. */
  readonly props?: Schema.Codec<Props, any> | undefined;
}): Definition<Name, Props> {
  return {
    make: ({ head, view }) =>
      Component.define({
        name,
        props,
        // oxlint-disable-next-line broadside/prefer-null-model -- The published template type names `{}` as its Model
        model: Schema.Struct({}),
        message: Schema.Never,
        elements: vocabulary,
      }).make({ init: () => ({}), update: {}, head, view }),
  };
}
