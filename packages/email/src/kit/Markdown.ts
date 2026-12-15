/**
 * Markdown, rendered to styled email markup.
 *
 * Ported from react-email's `Markdown` component, MIT License, Copyright 2024 Plus Five Five, Inc.
 *
 * @stability experimental
 * @since 0.1.0
 */
import { memoize } from 'effect/Function';
import * as Option from 'effect/Option';
import type { Markdown as Md } from 'effect/ui/html';
import * as MarkdownParser from 'effect/ui/html/MarkdownParser';
import * as View from 'effect/ui/View';

import type * as Email from '../Email.ts';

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

const heading: Email.Style = { fontWeight: '500', paddingTop: 20 };

const codeInline: Email.Style = {
  color: '#212529',
  fontSize: '87.5%',
  display: 'inline',
  background: ' #f8f8f8',
  fontFamily: 'SFMono-Regular,Menlo,Monaco,Consolas,monospace',
};

const defaults: MarkdownStyles = {
  h1: { ...heading, fontSize: '2.5rem' },
  h2: { ...heading, fontSize: '2rem' },
  h3: { ...heading, fontSize: '1.75rem' },
  h4: { ...heading, fontSize: '1.5rem' },
  h5: { ...heading, fontSize: '1.25rem' },
  h6: { ...heading, fontSize: '1rem' },
  blockQuote: {
    background: '#f9f9f9',
    borderLeft: '10px solid #ccc',
    margin: '1.5em 10px',
    padding: '1em 10px',
  },
  bold: { fontWeight: 'bold' },
  italic: { fontStyle: 'italic' },
  link: { color: '#007bff', textDecoration: 'underline', backgroundColor: 'transparent' },
  codeBlock: {
    ...codeInline,
    display: 'block',
    paddingTop: 10,
    paddingRight: 10,
    paddingLeft: 10,
    paddingBottom: 1,
    marginBottom: 20,
    background: ' #f8f8f8',
    wordWrap: 'break-word',
  },
  codeInline: { ...codeInline, wordWrap: 'break-word' },
};

const pixels: ReadonlySet<string> = new Set([
  'width',
  'height',
  'margin',
  'marginTop',
  'marginRight',
  'marginBottom',
  'marginLeft',
  'padding',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'borderWidth',
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'outlineWidth',
  'top',
  'right',
  'bottom',
  'left',
  'fontSize',
  'letterSpacing',
  'wordSpacing',
  'maxWidth',
  'minWidth',
  'maxHeight',
  'minHeight',
  'borderRadius',
  'borderTopLeftRadius',
  'borderTopRightRadius',
  'borderBottomLeftRadius',
  'borderBottomRightRadius',
  'textIndent',
  'gridColumnGap',
  'gridRowGap',
  'gridGap',
  'translateX',
  'translateY',
]);

const written = memoize((style: Email.Style): string =>
  Object.entries(style)
    .flatMap(([property, value]) =>
      value === undefined || value === null || value === false || value === ''
        ? []
        : [
            `${property.replaceAll(/([a-z0-9])([A-Z])/gu, '$1-$2').toLowerCase()}:${
              typeof value === 'number' && pixels.has(property) ? `${value}px` : String(value)
            }`,
          ],
    )
    .join(';'),
);

const css = (style: Email.Style | undefined): string | undefined =>
  style === undefined ? undefined : written(style) || undefined;

const alignments: Readonly<Record<Md.Alignment, string | undefined>> = {
  None: undefined,
  Left: 'left',
  Center: 'center',
  Right: 'right',
};

type Tags =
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
 * own; an HTML comment is left out. So is a link or image whose URL isn't relative, `http:`, `https:`,
 * `mailto:` or `tel:`. An entity such as `&copy;` is written as its
 * character.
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
 * const Notes = Email.component({
 *   name: "Notes",
 *   props: Schema.Struct({ notes: Schema.String }),
 *   model: Schema.Struct({}),
 *   message: Schema.Never
 * }).make({
 *   init: () => ({}),
 *   update: {},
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
export const Markdown = <Msg>(
  h: Pick<Email.Tags<Msg>, Tags>,
  options: { readonly props: MarkdownProps },
): Email.Element<Msg, never, 'div'> => {
  const { markdownCustomStyles, source } = options.props;
  const styles: MarkdownStyles = { ...defaults, ...markdownCustomStyles };
  const { document } = MarkdownParser.parseMarkdownLenient(source, {
    islands: {},
    inlineIslands: {},
  });

  const inline = (nodes: ReadonlyArray<Md.Inline>): Array<View.Input<Msg, never>> =>
    nodes.flatMap((node): Array<View.Input<Msg, never>> => {
      switch (node._tag) {
        case 'Text': {
          return [node.value];
        }
        case 'InlineCode': {
          return [h.code.attr('style', css(styles.codeInline)).children(node.value)];
        }
        case 'HardBreak': {
          return [h.br.attr('style', css(styles.br))];
        }
        case 'Emphasis': {
          return [h.em.attr('style', css(styles.italic)).children(...inline(node.content))];
        }
        case 'Strong': {
          return [h.strong.attr('style', css(styles.bold)).children(...inline(node.content))];
        }
        case 'Strikethrough': {
          return [h.del.attr('style', css(styles.strikethrough)).children(...inline(node.content))];
        }
        case 'Link': {
          return [
            h.a
              .attrs({
                href: node.url,
                target: '_blank',
                title: Option.getOrUndefined(node.title),
                style: css(styles.link),
              })
              .children(...inline(node.content)),
          ];
        }
        case 'Image': {
          return [
            h.img.attrs({
              src: node.url,
              alt: node.alt,
              title: Option.getOrUndefined(node.title),
              style: css(styles.image),
            }),
          ];
        }
        case 'InlineIsland': {
          return inline(node.content);
        }
      }
    });

  const cell = (
    tag: 'th' | 'td',
    content: ReadonlyArray<Md.Inline>,
    alignment: Md.Alignment | undefined,
  ): Array<View.Input<Msg, never>> => [
    h[tag]
      .attrs({ align: alignments[alignment ?? 'None'], style: css(styles[tag]) })
      .children(...inline(content)),
    '\n',
  ];

  const row = (
    tag: 'th' | 'td',
    cells: ReadonlyArray<Md.TableCell>,
    table: Md.Table,
  ): Array<View.Input<Msg, never>> => [
    h.tr
      .attr('style', css(styles.tr))
      .children(
        '\n',
        ...table.headerRow.cells.flatMap((_, index) =>
          cell(tag, cells[index]?.content ?? [], table.alignments[index]),
        ),
      ),
    '\n',
  ];

  const item = (blocks: ReadonlyArray<Md.Block>, loose: boolean): Array<View.Input<Msg, never>> =>
    blocks.flatMap((block) =>
      block._tag === 'Paragraph' && !loose ? inline(block.content) : render(block),
    );

  const render = (block: Md.Block): Array<View.Input<Msg, never>> => {
    switch (block._tag) {
      case 'Heading': {
        const tag = `h${block.level}` as const;
        return [h[tag].attr('style', css(styles[tag])).children(...inline(block.content))];
      }
      case 'Paragraph': {
        return [h.p.attr('style', css(styles.p)).children(...inline(block.content)), '\n'];
      }
      case 'CodeBlock': {
        return [
          h.pre
            .attr('style', css(styles.codeBlock))
            .children(h.code(`${block.value.replace(/\n$/u, '')}\n`)),
          '\n',
        ];
      }
      case 'List': {
        const list = block.isOrdered ? h.ol : h.ul;
        const start = Option.getOrElse(block.startNumber, () => 1);
        const loose = block.items.some(
          (each) => each.blocks.filter((child) => child._tag === 'Paragraph').length > 1,
        );
        return [
          list
            .attrs({
              start: block.isOrdered && start !== 1 ? String(start) : undefined,
              style: css(block.isOrdered ? styles.ol : styles.ul),
            })
            .children(
              '\n',
              ...block.items.flatMap((each) => [
                h.li.attr('style', css(styles.li)).children(...item(each.blocks, loose)),
                '\n',
              ]),
            ),
          '\n',
        ];
      }
      case 'Blockquote': {
        return [
          h.blockquote
            .attr('style', css(styles.blockQuote))
            .children('\n', ...block.blocks.flatMap(render)),
          '\n',
        ];
      }
      case 'ThematicBreak': {
        return [h.hr.attr('style', css(styles.hr)), '\n'];
      }
      case 'Table': {
        return [
          h.table
            .attrs({ role: 'presentation', style: css(styles.table) })
            .children(
              '\n',
              h.thead
                .attr('style', css(styles.thead))
                .children('\n', ...row('th', block.headerRow.cells, block)),
              '\n',
              h.tbody
                .attr('style', css(styles.tbody))
                .children(...block.bodyRows.flatMap((each) => row('td', each.cells, block))),
            ),
          '\n',
        ];
      }
      case 'Island': {
        return block.blocks.flatMap(render);
      }
    }
  };

  const content = document.blocks.flatMap(render);
  return h.div.forward((node) => {
    const { style, ...attrs } = node.elementAttrs;
    return h.div.attrs({ ...attrs, style }).children(...content, ...View.build(node, []).children);
  });
};
