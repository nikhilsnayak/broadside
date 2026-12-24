// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-email: packages/react-email/src/components/font/font.tsx,
//   packages/react-email/src/components/head/head.tsx,
//   packages/react-email/src/components/html/html.tsx,
//   packages/react-email/src/components/preview/preview.tsx, packages/render/src/node/render.tsx

import type { Renderer } from 'effect/ui';

import * as EmailHead from '../EmailHead.ts';
import { escape, writeAttributes, writeNodes } from './htmlNodes.ts';
import { previewMaxLength } from './preview.ts';
import * as rawText from './rawText.ts';
import { withoutRanges } from './serverNode.ts';

const doctype =
  '<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">';

const defaultMeta =
  '<meta content="text/html; charset=UTF-8" http-equiv="Content-Type"/><meta name="x-apple-disable-message-reformatting"/>';

const noBreakSpace = '\u00A0';
const zeroWidthNonJoiner = '\u200C';
const zeroWidthSpace = '\u200B';
const zeroWidthJoiner = '\u200D';
const byteOrderMark = '\uFEFF';

const previewPadding =
  noBreakSpace + zeroWidthNonJoiner + zeroWidthSpace + zeroWidthJoiner + byteOrderMark;

function fontCss(font: EmailHead.Font): string {
  const src =
    font.webFont === undefined
      ? ''
      : `src: url(${font.webFont.url}) format('${font.webFont.format}');`;
  return `
    @font-face {
      font-family: '${font.fontFamily}';
      font-style: ${font.fontStyle};
      font-weight: ${font.fontWeight};
      mso-font-alt: '${font.fallbackFontFamily[0] ?? ''}';
      ${src}
    }

    * {
      font-family: '${font.fontFamily}', ${font.fallbackFontFamily.join(', ')};
    }
  `;
}

function writeStyle(css: string): string {
  return `<style>${rawText.headStyle(css)}</style>`;
}

function writeMeta({ content, name, property }: EmailHead.Meta): string {
  const identifier =
    name === undefined ? `property="${escape(property ?? '')}"` : `name="${escape(name)}"`;
  return `<meta ${identifier} content="${escape(content)}"/>`;
}

function writeHead(head: EmailHead.EmailHead): string {
  const title = EmailHead.head.title(head);
  const titleTag = title === undefined ? '' : `<title>${escape(title)}</title>`;
  const metaTags = head.meta.map(writeMeta).join('');
  return [
    '<head>',
    defaultMeta,
    head.title === undefined ? metaTags + titleTag : titleTag + metaTags,
    ...head.fonts.map((font) => writeStyle(fontCss(font))),
    ...head.styles.map((style) => writeStyle(style.css)),
    '</head>',
  ].join('');
}

function writePreview({ text }: EmailHead.Preview): string {
  const padding =
    text.length < previewMaxLength
      ? `<div>${previewPadding.repeat(previewMaxLength - text.length)}</div>`
      : '';
  return `<div style="display:none;overflow:hidden;line-height:1px;opacity:0;max-height:0;max-width:0" data-skip-in-text="true">${escape(text)}${padding}</div>`;
}

function writeBody(
  nodes: ReadonlyArray<Renderer.ServerNode>,
  preview: EmailHead.Preview | undefined,
): string {
  const roots = withoutRanges(nodes);
  const [root] = roots;
  const { attrs, children } =
    roots.length === 1 && root?._tag === 'Element' && root.tag === 'body'
      ? root
      : { attrs: {}, children: roots };
  const previewText = preview === undefined ? '' : writePreview(preview);
  return `<body${writeAttributes('body', attrs)}>${previewText}${writeNodes(children)}</body>`;
}

export function writeDocument(
  nodes: ReadonlyArray<Renderer.ServerNode>,
  head: EmailHead.EmailHead,
): string {
  const dir = escape(head.html.dir ?? 'ltr');
  const lang = escape(head.html.lang ?? 'en');
  return `${doctype}<html dir="${dir}" lang="${lang}">${writeHead(head)}${writeBody(nodes, head.preview)}</html>`;
}
