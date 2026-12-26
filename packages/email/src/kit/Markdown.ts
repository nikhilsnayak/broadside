/**
 * Markdown, rendered to styled email markup.
 *
 * Ported from, with licenses in THIRD_PARTY_NOTICES.md:
 * - react-email: packages/react-email/src/components/markdown/markdown.tsx,
 *   packages/react-email/src/components/markdown/styles.ts
 *
 * @stability experimental
 * @since 0.1.0
 */
import * as Option from 'effect/Option';
// oxlint-disable-next-line broadside/no-renamed-effect-imports -- This module exports its own `Markdown`
import type { Markdown as Md } from 'effect/ui/html';
import * as MarkdownParser from 'effect/ui/html/MarkdownParser';
import * as View from 'effect/ui/View';

import type * as Email from '../Email.ts';
import { defaultStyles, styleText } from '../internal/markdownStyle.ts';

/**
 * The style of each element `Markdown` writes, keyed by element. A key set
 * here replaces that element's whole default style.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export interface MarkdownStyles {
  readonly h1?: Email.Style | undefined;
  readonly h2?: Email.Style | undefined;
  readonly h3?: Email.Style | undefined;
  readonly h4?: Email.Style | undefined;
  readonly h5?: Email.Style | undefined;
  readonly h6?: Email.Style | undefined;
  readonly blockQuote?: Email.Style | undefined;
  readonly bold?: Email.Style | undefined;
  readonly italic?: Email.Style | undefined;
  readonly link?: Email.Style | undefined;
  readonly codeBlock?: Email.Style | undefined;
  readonly codeInline?: Email.Style | undefined;
  readonly p?: Email.Style | undefined;
  readonly li?: Email.Style | undefined;
  readonly ul?: Email.Style | undefined;
  readonly ol?: Email.Style | undefined;
  readonly image?: Email.Style | undefined;
  readonly br?: Email.Style | undefined;
  readonly hr?: Email.Style | undefined;
  readonly table?: Email.Style | undefined;
  readonly thead?: Email.Style | undefined;
  readonly tbody?: Email.Style | undefined;
  readonly tr?: Email.Style | undefined;
  readonly th?: Email.Style | undefined;
  readonly td?: Email.Style | undefined;
  readonly strikethrough?: Email.Style | undefined;
}

/**
 * Props for `Markdown`.
 *
 * **Details**
 *
 * - `source`: the Markdown text.
 * - `markdownCustomStyles`: styles that replace the defaults, per element.
 *
 * **Gotchas**
 *
 * A style object in `markdownCustomStyles` is read once. To change a style
 * between renders, pass a new object.
 *
 * @stability experimental
 * @category models
 * @since 0.1.0
 */
export interface MarkdownProps {
  readonly source: string;
  readonly markdownCustomStyles?: MarkdownStyles | undefined;
}

const alignmentValues: Readonly<Record<Md.Alignment, string | undefined>> = {
  None: undefined,
  Left: 'left',
  Center: 'center',
  Right: 'right',
};

type MarkdownTag =
  | 'a'
  | 'blockquote'
  | 'br'
  | 'code'
  | 'del'
  | 'div'
  | 'em'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'h5'
  | 'h6'
  | 'hr'
  | 'img'
  | 'li'
  | 'ol'
  | 'p'
  | 'pre'
  | 'strong'
  | 'table'
  | 'tbody'
  | 'td'
  | 'th'
  | 'thead'
  | 'tr'
  | 'ul';

interface Context<Msg> {
  readonly h: Pick<Email.Tags<Msg>, MarkdownTag>;
  readonly styles: MarkdownStyles;
}

type Output<Msg> = Array<View.Input<Msg>>;

function renderInlines<Msg>(context: Context<Msg>, nodes: ReadonlyArray<Md.Inline>): Output<Msg> {
  const { h, styles } = context;
  return nodes.flatMap((node): Output<Msg> => {
    switch (node._tag) {
      case 'Text': {
        return [node.value];
      }
      case 'InlineCode': {
        return [h.code.attr('style', styleText(styles.codeInline)).children(node.value)];
      }
      case 'HardBreak': {
        return [h.br.attr('style', styleText(styles.br))];
      }
      case 'Emphasis': {
        return [
          h.em
            .attr('style', styleText(styles.italic))
            .children(...renderInlines(context, node.content)),
        ];
      }
      case 'Strong': {
        return [
          h.strong
            .attr('style', styleText(styles.bold))
            .children(...renderInlines(context, node.content)),
        ];
      }
      case 'Strikethrough': {
        return [
          h.del
            .attr('style', styleText(styles.strikethrough))
            .children(...renderInlines(context, node.content)),
        ];
      }
      case 'Link': {
        return [
          h.a
            .attrs({
              href: node.url,
              target: '_blank',
              title: node.title.pipe(Option.getOrUndefined) || undefined,
              style: styleText(styles.link),
            })
            .children(...renderInlines(context, node.content)),
        ];
      }
      case 'Image': {
        return [
          h.img.attrs({
            src: node.url,
            alt: node.alt,
            title: node.title.pipe(Option.getOrUndefined) || undefined,
            style: styleText(styles.image),
          }),
        ];
      }
      case 'InlineIsland': {
        return renderInlines(context, node.content);
      }
    }
  });
}

function hasTwoParagraphs(item: Md.ListItem): boolean {
  return item.blocks.filter((block) => block._tag === 'Paragraph').length > 1;
}

function renderList<Msg>(
  context: Context<Msg>,
  { isOrdered, items, startNumber }: Md.List,
): Output<Msg> {
  const { h, styles } = context;
  const start = startNumber.pipe(Option.getOrElse(() => 1));
  const isLoose = items.some(hasTwoParagraphs);
  const itemContent = (block: Md.Block): Output<Msg> =>
    block._tag === 'Paragraph' && !isLoose
      ? renderInlines(context, block.content)
      : renderBlock(context, block);
  return [
    (isOrdered ? h.ol : h.ul)
      .attrs({
        start: isOrdered && start !== 1 ? String(start) : undefined,
        style: styleText(isOrdered ? styles.ol : styles.ul),
      })
      .children(
        '\n',
        ...items.flatMap((item) => [
          h.li.attr('style', styleText(styles.li)).children(...item.blocks.flatMap(itemContent)),
          '\n',
        ]),
      ),
    '\n',
  ];
}

function renderTable<Msg>(
  context: Context<Msg>,
  { alignments, bodyRows, headerRow }: Md.Table,
): Output<Msg> {
  const { h, styles } = context;
  const row = (tag: 'th' | 'td', { cells }: Md.TableRow): Output<Msg> => [
    h.tr.attr('style', styleText(styles.tr)).children(
      '\n',
      ...headerRow.cells.flatMap((_, column) => [
        h[tag]
          .attrs({
            align: alignmentValues[alignments[column] ?? 'None'],
            style: styleText(styles[tag]),
          })
          .children(...renderInlines(context, cells[column]?.content ?? [])),
        '\n',
      ]),
    ),
    '\n',
  ];
  return [
    h.table
      .attrs({ role: 'presentation', style: styleText(styles.table) })
      .children(
        '\n',
        h.thead.attr('style', styleText(styles.thead)).children('\n', ...row('th', headerRow)),
        '\n',
        h.tbody
          .attr('style', styleText(styles.tbody))
          .children(...bodyRows.flatMap((bodyRow) => row('td', bodyRow))),
      ),
    '\n',
  ];
}

function renderBlock<Msg>(context: Context<Msg>, block: Md.Block): Output<Msg> {
  const { h, styles } = context;
  switch (block._tag) {
    case 'Heading': {
      const tag = `h${block.level}` as const;
      return [
        h[tag]
          .attr('style', styleText(styles[tag]))
          .children(...renderInlines(context, block.content)),
      ];
    }
    case 'Paragraph': {
      return [
        h.p.attr('style', styleText(styles.p)).children(...renderInlines(context, block.content)),
        '\n',
      ];
    }
    case 'CodeBlock': {
      const code = h.code(`${block.value.replace(/\n$/u, '')}\n`);
      return [h.pre.attr('style', styleText(styles.codeBlock)).children(code), '\n'];
    }
    case 'List': {
      return renderList(context, block);
    }
    case 'Blockquote': {
      return [
        h.blockquote
          .attr('style', styleText(styles.blockQuote))
          .children('\n', ...block.blocks.flatMap((child) => renderBlock(context, child))),
        '\n',
      ];
    }
    case 'ThematicBreak': {
      return [h.hr.attr('style', styleText(styles.hr)), '\n'];
    }
    case 'Table': {
      return renderTable(context, block);
    }
    case 'Island': {
      return block.blocks.flatMap((child) => renderBlock(context, child));
    }
  }
}

/**
 * Markdown: a `<div>` holding the Markdown in `source`, as styled email
 * markup. Chain styles and attributes on the `<div>`, as on `h.div`;
 * children chained on it follow the Markdown.
 *
 * **Details**
 *
 * The Markdown is CommonMark with GFM tables and strikethrough. Each element
 * gets a default style, which `markdownCustomStyles` replaces per element:
 * headings are weight 500 with 20px above, from 2.5rem for `#` down to 1rem
 * for `######`; links are `#007bff` and underlined; code is monospace on
 * `#f8f8f8`; block quotes have a grey left border. Links open in a new tab,
 * and tables are presentation tables.
 *
 * Raw HTML, reference links and images, footnotes and any other syntax
 * outside that is written as text, so the Markdown can't add markup of its
 * own; an HTML comment is left out. A link or image whose URL isn't relative,
 * `http:`, `https:`, `mailto:` or `tel:` keeps only its text. An entity such
 * as `&copy;` is written as its character.
 *
 * **Gotchas**
 *
 * A list is written tight, without paragraphs in its items, unless an item
 * has two paragraphs; blank lines between items alone don't loosen it. A task list's checkboxes are
 * left out.
 *
 * **Example** (Release notes)
 *
 * ```ts
 * import { Email } from "@broadside/email"
 * import { Body, Markdown } from "@broadside/email/kit"
 * import { Schema } from "effect"
 *
 * const Notes = Email.template({
 *   name: "Notes",
 *   props: Schema.Struct({ notes: Schema.String })
 * }).make({
 *   view: (h) =>
 *     Body(h).children(
 *       Markdown(h, {
 *         props: { source: h.props.notes, markdownCustomStyles: { h1: { fontSize: 24 } } }
 *       }).style({ padding: 16 })
 *     )
 * })
 * ```
 *
 * @stability experimental
 * @category components
 * @since 0.1.0
 */
export function Markdown<Msg>(
  h: Pick<Email.Tags<Msg>, MarkdownTag>,
  options: { readonly props: MarkdownProps },
): Email.Element<Msg, never, 'div'> {
  const { markdownCustomStyles, source } = options.props;
  const { document } = MarkdownParser.parseMarkdownLenient(source, {
    islands: {},
    inlineIslands: {},
  });
  const context: Context<Msg> = { h, styles: { ...defaultStyles, ...markdownCustomStyles } };
  const content = document.blocks.flatMap((block) => renderBlock(context, block));
  return h.div.forward((node) => {
    const { style, ...attrs } = node.elementAttrs;
    return h.div.attrs({ ...attrs, style }).children(...content, ...View.build(node, []).children);
  });
}
