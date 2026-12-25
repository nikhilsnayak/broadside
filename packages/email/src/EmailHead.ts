/**
 * The email vocabulary's head: the preview text, web fonts, meta tags, inline
 * styles, and the `lang` and `dir` attributes of `<html>`, on top of the
 * host-neutral `Head.title` and `Head.titleTemplate`.
 *
 * A template returns these entries from its `head` option. The renderer folds
 * the template tree into one `EmailHead` and writes it into the email's
 * `<head>`.
 *
 * **Merge rules**
 *
 * - A node's value is its own entries followed by its children's values, so
 *   a descendant overrides its ancestors. Children are taken in the order of
 *   their paths. The node's `reduce` entries then map the value, in written
 *   order.
 * - The title, the preview, `lang` and `dir` each have one entry. A meta tag
 *   is identified by its `key`, else its `name` or `property`; a style by its
 *   `key`, else its CSS; a font by its family, style and weight.
 * - Siblings that set one of these to the same value pass it up once. When
 *   they set different values it's left unset, and reported as a
 *   `Head.Conflict` unless a `reduce` above them sets it.
 * - Titles follow `Head`'s template rule.
 *
 * **Example** (A layout and a template)
 *
 * ```ts
 * import { Head } from "effect/ui"
 * import { EmailHead } from "@broadside/email"
 *
 * const head = EmailHead.merge({
 *   entries: [EmailHead.lang("en")],
 *   children: [{
 *     entries: [EmailHead.preview("Your order has shipped"), Head.title("Shipped")],
 *     children: []
 *   }]
 * })
 *
 * head.title // => "Shipped"
 * head.preview?.text // => "Your order has shipped"
 * head.html.lang // => "en"
 * ```
 *
 * Ported from, with licenses in THIRD_PARTY_NOTICES.md:
 * - Effect: packages/effect/src/ui/html/HtmlHead.ts
 *
 * @stability experimental
 * @since 0.1.0
 */
import type { View } from 'effect/ui';
import * as Head from 'effect/ui/Head';

import * as headFold from './internal/headFold.ts';
import { previewMaxLength } from './internal/preview.ts';
import * as rawText from './internal/rawText.ts';

/**
 * One entry of the email vocabulary's head: `Head`'s entries, or one of the
 * email ones.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export type Entry = Head.Entry | Reduce | Preview | Font | Meta | Style | Lang | Dir;

/**
 * The preview text: the line a mail client shows after the subject.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export interface Preview {
  readonly _tag: 'Preview';
  readonly text: string;
  readonly useTitleTag: boolean;
}

/**
 * A generic font family, for a client that can't load the web font.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export type FallbackFont =
  | 'Arial'
  | 'Helvetica'
  | 'Verdana'
  | 'Georgia'
  | 'Times New Roman'
  | 'serif'
  | 'sans-serif'
  | 'monospace'
  | 'cursive'
  | 'fantasy';

/**
 * The format of a web font file.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export type FontFormat = 'woff' | 'woff2' | 'truetype' | 'opentype' | 'embedded-opentype' | 'svg';

/**
 * A font face, with the fallbacks every element uses after it.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export interface Font {
  readonly _tag: 'Font';
  readonly fontFamily: string;
  readonly fallbackFontFamily: ReadonlyArray<FallbackFont>;
  readonly webFont: { readonly url: string; readonly format: FontFormat } | undefined;
  readonly fontStyle: string;
  readonly fontWeight: string | number;
}

/**
 * A `<meta>` tag, named by `name` or by `property`.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export interface Meta {
  readonly _tag: 'Meta';
  readonly name: string | undefined;
  readonly property: string | undefined;
  readonly content: string;
  readonly key: string | undefined;
}

/**
 * An inline stylesheet in the email's `<head>`.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export interface Style {
  readonly _tag: 'Style';
  readonly css: string;
  readonly key: string | undefined;
}

/**
 * The `lang` attribute of `<html>`.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export interface Lang {
  readonly _tag: 'Lang';
  readonly code: string;
}

/**
 * The `dir` attribute of `<html>`.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export interface Dir {
  readonly _tag: 'Dir';
  readonly dir: 'ltr' | 'rtl';
}

/**
 * Sets the preview text, cut to its first 200 characters.
 *
 * **Details**
 *
 * With `useTitleTag`, which defaults to `true`, the preview is also the
 * email's title when no `Head.title` is set. An email has one `<title>`, so a
 * `Head.title` wins over the preview.
 *
 * Ported from, with licenses in THIRD_PARTY_NOTICES.md:
 * - react-email: packages/react-email/src/components/preview/preview.tsx
 *
 * @stability experimental
 * @category constructors
 * @since 0.1.0
 */
export function preview(
  text: string,
  options?: { readonly useTitleTag?: boolean | undefined },
): Preview {
  return {
    _tag: 'Preview',
    text: text.slice(0, previewMaxLength),
    useTitleTag: options?.useTitleTag ?? true,
  };
}

/**
 * Adds a font face, and sets it on every element, followed by its fallbacks.
 *
 * **Details**
 *
 * `fontStyle` defaults to `"normal"` and `fontWeight` to `400`. Outlook, which
 * ignores web fonts, uses the first fallback.
 *
 * **Example** (A web font)
 *
 * ```ts
 * import { EmailHead } from "@broadside/email"
 *
 * const roboto = EmailHead.font({
 *   fontFamily: "Roboto",
 *   fallbackFontFamily: "Verdana",
 *   webFont: { url: "https://fonts.gstatic.com/s/roboto/v27/KFOmCnqEu92Fr1Mu4mxKKTU1Kg.woff2", format: "woff2" }
 * })
 * ```
 *
 * **Gotchas**
 *
 * Gmail, Yahoo and Outlook on Windows don't load web fonts: they use the
 * fallbacks.
 *
 * Ported from, with licenses in THIRD_PARTY_NOTICES.md:
 * - react-email: packages/react-email/src/components/font/font.tsx
 *
 * @stability experimental
 * @category constructors
 * @since 0.1.0
 */
export function font(options: {
  readonly fontFamily: string;
  readonly fallbackFontFamily: FallbackFont | ReadonlyArray<FallbackFont>;
  readonly webFont?: { readonly url: string; readonly format: FontFormat } | undefined;
  readonly fontStyle?: string | undefined;
  readonly fontWeight?: string | number | undefined;
}): Font {
  return {
    _tag: 'Font',
    fontFamily: options.fontFamily,
    fallbackFontFamily:
      typeof options.fallbackFontFamily === 'string'
        ? [options.fallbackFontFamily]
        : options.fallbackFontFamily,
    webFont: options.webFont,
    fontStyle: options.fontStyle ?? 'normal',
    fontWeight: options.fontWeight ?? 400,
  };
}

/**
 * Adds a `<meta>` tag. Its identity is `key`, else the `name` or `property`.
 *
 * **Details**
 *
 * The renderer always writes the `Content-Type` and
 * `x-apple-disable-message-reformatting` tags, so they aren't entries.
 *
 * @stability experimental
 * @category constructors
 * @since 0.1.0
 */
export function meta(
  options:
    | { readonly name: string; readonly content: string; readonly key?: string | undefined }
    | { readonly property: string; readonly content: string; readonly key?: string | undefined },
): Meta {
  return {
    _tag: 'Meta',
    name: 'name' in options ? options.name : undefined,
    property: 'property' in options ? options.property : undefined,
    content: options.content,
    key: options.key,
  };
}

/**
 * Adds an inline stylesheet, such as the media queries of a responsive
 * layout.
 *
 * **Details**
 *
 * Entries share one tag per `key`, or per CSS text without a key. `</style`
 * is escaped as `<\/style`, CRLF and CR become LF, and NUL becomes U+FFFD.
 *
 * **Example** (Stacking columns on small screens)
 *
 * ```ts
 * import { EmailHead } from "@broadside/email"
 *
 * const stack = EmailHead.style(
 *   "@media (max-width:600px){.stack{display:block !important;width:100% !important}}"
 * )
 * ```
 *
 * **Gotchas**
 *
 * Gmail drops a whole `<style>` block with a syntax error in it.
 *
 * @stability experimental
 * @category constructors
 * @since 0.1.0
 */
export function style(css: string, options?: { readonly key?: string | undefined }): Style {
  return {
    _tag: 'Style',
    css: rawText.headStyle(css),
    key: options?.key,
  };
}

/**
 * Sets the `lang` attribute of `<html>`. The renderer writes `"en"` when no
 * entry sets it.
 *
 * @stability experimental
 * @category constructors
 * @since 0.1.0
 */
export function lang(code: string): Lang {
  return { _tag: 'Lang', code };
}

/**
 * Sets the `dir` attribute of `<html>`. The renderer writes `"ltr"` when no
 * entry sets it.
 *
 * @stability experimental
 * @category constructors
 * @since 0.1.0
 */
export function dir(dir: 'ltr' | 'rtl'): Dir {
  return { _tag: 'Dir', dir };
}

/**
 * The folded head of a template tree, ready to render.
 *
 * **Details**
 *
 * `title` has the templates applied, and `preview` is the preview entry
 * that won. `meta`, `fonts` and `styles` hold one
 * entry per identity, in the order each identity was first contributed: a
 * node's own entries as written, then its children's, ordered by path.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export interface EmailHead extends Head.Head {
  readonly title: string | undefined;
  readonly preview: Preview | undefined;
  readonly meta: ReadonlyArray<Meta>;
  readonly fonts: ReadonlyArray<Font>;
  readonly styles: ReadonlyArray<Style>;
  readonly html: {
    readonly lang: string | undefined;
    readonly dir: 'ltr' | 'rtl' | undefined;
  };
}

/**
 * Maps the folded head of its node, its own entries merged with its
 * children's values, with every email field in view.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export interface Reduce {
  readonly _tag: 'EmailHeadReduce';
  readonly apply: (below: EmailHead) => EmailHead;
}

/**
 * Maps the folded head of the template and everything its view placed, such
 * as settling a preview its children disagree on.
 *
 * **Details**
 *
 * It runs with the node's other reduce entries, `Head.reduce`'s included,
 * in written order, after its own entries and its children's values are
 * merged. `Head.merge` ignores it.
 *
 * @stability experimental
 * @category constructors
 * @since 0.1.0
 */
export function reduce(apply: (below: EmailHead) => EmailHead): Reduce {
  return {
    _tag: 'EmailHeadReduce',
    apply,
  };
}

/**
 * The head with no entries.
 *
 * @stability experimental
 * @category constants
 * @since 0.1.0
 */
export const empty: EmailHead = {
  title: undefined,
  preview: undefined,
  meta: [],
  fonts: [],
  styles: [],
  html: { lang: undefined, dir: undefined },
};

function identity(entry: Meta | Font | Style): string {
  switch (entry._tag) {
    case 'Meta': {
      if (entry.key !== undefined) {
        return `meta key:${entry.key}`;
      }
      return entry.name === undefined
        ? `meta property:${entry.property}`
        : `meta name:${entry.name}`;
    }
    case 'Font': {
      return `font ${JSON.stringify([entry.fontFamily, entry.fontStyle, String(entry.fontWeight)])}`;
    }
    case 'Style': {
      return entry.key === undefined ? `style css:${entry.css}` : `style key:${entry.key}`;
    }
  }
}

function slotsOf(head: EmailHead): ReadonlyMap<string, string> {
  const out = new Map<string, string>();
  if (head.title !== undefined) {
    out.set('title', head.title);
  }
  if (head.preview !== undefined) {
    out.set('preview', JSON.stringify([head.preview.text, head.preview.useTitleTag]));
  }
  if (head.html.lang !== undefined) {
    out.set('lang', head.html.lang);
  }
  if (head.html.dir !== undefined) {
    out.set('dir', head.html.dir);
  }
  for (const entry of head.meta) {
    out.set(
      identity(entry),
      entry.key === undefined
        ? entry.content
        : JSON.stringify([entry.name, entry.property, entry.content]),
    );
  }
  for (const entry of head.fonts) {
    out.set(
      identity(entry),
      JSON.stringify([entry.fallbackFontFamily, entry.webFont?.url, entry.webFont?.format]),
    );
  }
  for (const entry of head.styles) {
    out.set(identity(entry), entry.css);
  }
  return out;
}

function headOf(entries: ReadonlyArray<Entry>): EmailHead {
  return {
    title: undefined,
    preview: entries.findLast((entry) => entry._tag === 'Preview'),
    meta: entries.filter((entry) => entry._tag === 'Meta'),
    fonts: entries.filter((entry) => entry._tag === 'Font'),
    styles: entries.filter((entry) => entry._tag === 'Style'),
    html: {
      lang: entries.findLast((entry) => entry._tag === 'Lang')?.code,
      dir: entries.findLast((entry) => entry._tag === 'Dir')?.dir,
    },
  };
}

function lastSet<A>(values: ReadonlyArray<A | undefined>): A | undefined {
  return values.findLast((value) => value !== undefined);
}

function lastPerIdentity<A extends Meta | Font | Style>(
  entries: ReadonlyArray<A>,
  conflicted: ReadonlySet<string>,
): ReadonlyArray<A> {
  const byIdentity = new Map(entries.map((entry) => [identity(entry), entry]));
  for (const slot of conflicted) {
    byIdentity.delete(slot);
  }
  return [...byIdentity.values()];
}

function combine(
  node: Head.Tree<Entry>,
  children: ReadonlyArray<EmailHead>,
  conflicted: ReadonlySet<string>,
): EmailHead {
  const heads = [headOf(node.entries), ...children];
  const ifAgreed = <A>(slot: string, value: A): A | undefined =>
    conflicted.has(slot) ? undefined : value;
  return {
    title: conflicted.has('title')
      ? undefined
      : Head.resolveTitle(node, lastSet(children.map((child) => child.title))),
    preview: ifAgreed('preview', lastSet(heads.map((head) => head.preview))),
    meta: lastPerIdentity(
      heads.flatMap((head) => head.meta),
      conflicted,
    ),
    fonts: lastPerIdentity(
      heads.flatMap((head) => head.fonts),
      conflicted,
    ),
    styles: lastPerIdentity(
      heads.flatMap((head) => head.styles),
      conflicted,
    ),
    html: {
      lang: ifAgreed('lang', lastSet(heads.map((head) => head.html.lang))),
      dir: ifAgreed('dir', lastSet(heads.map((head) => head.html.dir))),
    },
  };
}

function reducer(entry: Entry): ((below: EmailHead) => EmailHead) | undefined {
  return entry._tag === 'Reduce' || entry._tag === 'EmailHeadReduce' ? entry.apply : undefined;
}

/**
 * Folds a tree's entries into one `EmailHead`, applying each node's `reduce`
 * entries bottom up. The `Email` vocabulary installs it as its merge.
 *
 * **Details**
 *
 * A node's value is its own entries, then its children's values ordered by
 * path, so a descendant's entry wins over its ancestor's per identity. A
 * template or a reduce that throws is reported to its node's `onError` and
 * skipped.
 *
 * When siblings set the title, the preview, `lang`, `dir`, or a meta, font or
 * style of one identity to different values, it's left unset. A `reduce`
 * above them that sets it settles it. Otherwise `onConflict` gets a
 * `Head.Conflict` with every path that set it, sorted.
 *
 * @stability experimental
 * @category combinators
 * @since 0.1.0
 */
export function merge(tree: Head.Tree<Entry>, options?: Head.MergeOptions): EmailHead {
  const onConflict = options?.onConflict;
  return headFold.fold(
    tree,
    { combine, slots: slotsOf, reducer },
    onConflict === undefined
      ? undefined
      : (slot, paths) => {
          onConflict(Head.conflict(slot, paths));
        },
  );
}

/**
 * How the `Email` vocabulary folds its head: `merge`, and the email's title,
 * which the renderer writes in `<title>`.
 *
 * **Details**
 *
 * The title is the folded `title`, or else the preview's text when its
 * `useTitleTag` is on.
 *
 * @stability experimental
 * @category vocabulary
 * @since 0.1.0
 */
export const head: View.HeadFold<Entry, EmailHead> = {
  merge,
  title: (value) =>
    value.title ?? (value.preview?.useTitleTag === true ? value.preview.text : undefined),
};
