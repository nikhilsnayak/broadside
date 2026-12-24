// The document, head, preview and font markup are ported from react-email's `Html`, `Head`,
// `Preview` and `Font` components, MIT License, Copyright 2024 Plus Five Five, Inc.
import type { Renderer } from 'effect/ui';

import * as EmailHead from '../EmailHead.ts';
import { previewMaxLength } from './preview.ts';
import * as rawText from './rawText.ts';
import { blockedAttribute } from './url.ts';

const doctype =
  '<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">';

const defaultMeta =
  '<meta content="text/html; charset=UTF-8" http-equiv="Content-Type"/><meta name="x-apple-disable-message-reformatting"/>';

const voidTags: ReadonlySet<string> = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'source',
  'track',
  'wbr',
]);

const newlineTags: ReadonlySet<string> = new Set(['pre', 'listing', 'textarea']);

const previewPadding = ' ‌​‍﻿';

const special = /["&'<>]/u;

function escape(text: string): string {
  return special.test(text)
    ? text.replaceAll(/["&'<>]/gu, (char) => {
        switch (char) {
          case '"': {
            return '&quot;';
          }
          case '&': {
            return '&amp;';
          }
          case "'": {
            return '&#x27;';
          }
          case '<': {
            return '&lt;';
          }
          default: {
            return '&gt;';
          }
        }
      })
    : text;
}

const validName =
  // oxlint-disable-next-line no-misleading-character-class -- XML's name characters include joiners
  /^[:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD][:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\-.0-9\u00B7\u0300-\u036F\u203F-\u2040]*$/u;

export function written(tag: string, name: string, value: string): boolean {
  return (
    validName.test(name) &&
    !(name.length > 2 && /^on/iu.test(name)) &&
    !(value === '' && (name === 'src' || (name === 'href' && tag !== 'a'))) &&
    !blockedAttribute(name, value)
  );
}

function attributes(tag: string, attrs: Readonly<Record<string, string>>): string {
  let out = '';
  for (const [name, value] of Object.entries(attrs)) {
    if (written(tag, name, value)) {
      out += ` ${name}="${escape(value)}"`;
    }
  }
  return out;
}

function nodes(list: ReadonlyArray<Renderer.ServerNode>): string {
  return list.map(node).join('');
}

function textOf(list: ReadonlyArray<Renderer.ServerNode>): string {
  return list.map((from) => (from._tag === 'Text' ? from.text : textOf(from.children))).join('');
}

const textWriters: ReadonlyMap<string, (text: string) => string> = new Map([
  ['style', rawText.style],
  ['script', rawText.script],
  ['title', escape],
  ['textarea', escape],
]);

function inner(from: Extract<Renderer.ServerNode, { readonly _tag: 'Element' }>): string {
  const write = textWriters.get(from.tag);
  const content = write === undefined ? nodes(from.children) : write(textOf(from.children));
  return newlineTags.has(from.tag) && content.startsWith('\n') ? `\n${content}` : content;
}

function node(from: Renderer.ServerNode): string {
  switch (from._tag) {
    case 'Text': {
      return escape(from.text);
    }
    case 'Range': {
      return nodes(from.children);
    }
    case 'Element': {
      if (from.tag === 'mso') {
        return `<!--[if mso]>${nodes(from.children)}<![endif]-->`;
      }
      const open = `<${from.tag}${attributes(from.tag, from.attrs)}`;
      return voidTags.has(from.tag) ? `${open}/>` : `${open}>${inner(from)}</${from.tag}>`;
    }
  }
}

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

function meta(entry: EmailHead.Meta): string {
  return entry.name === undefined
    ? `<meta property="${escape(entry.property ?? '')}" content="${escape(entry.content)}"/>`
    : `<meta name="${escape(entry.name)}" content="${escape(entry.content)}"/>`;
}

function head(value: EmailHead.EmailHead): string {
  const title = EmailHead.head.title(value);
  const titleTag = title === undefined ? '' : `<title>${escape(title)}</title>`;
  return [
    '<head>',
    defaultMeta,
    value.title === undefined ? '' : titleTag,
    ...value.meta.map(meta),
    value.title === undefined ? titleTag : '',
    ...value.fonts.map((font) => `<style>${rawText.headStyle(fontCss(font))}</style>`),
    ...value.styles.map((entry) => `<style>${rawText.headStyle(entry.css)}</style>`),
    '</head>',
  ].join('');
}

function preview(entry: EmailHead.Preview | undefined): string {
  if (entry === undefined) {
    return '';
  }
  const padding =
    entry.text.length < previewMaxLength
      ? `<div>${previewPadding.repeat(previewMaxLength - entry.text.length)}</div>`
      : '';
  return `<div style="display:none;overflow:hidden;line-height:1px;opacity:0;max-height:0;max-width:0" data-skip-in-text="true">${escape(entry.text)}${padding}</div>`;
}

export function roots(
  list: ReadonlyArray<Renderer.ServerNode>,
): ReadonlyArray<Exclude<Renderer.ServerNode, { readonly _tag: 'Range' }>> {
  return list.flatMap((from) => (from._tag === 'Range' ? roots(from.children) : [from]));
}

function body(list: ReadonlyArray<Renderer.ServerNode>, value: EmailHead.EmailHead): string {
  const found = roots(list);
  const [only] = found;
  return found.length === 1 && only?._tag === 'Element' && only.tag === 'body'
    ? `<body${attributes('body', only.attrs)}>${preview(value.preview)}${nodes(only.children)}</body>`
    : `<body>${preview(value.preview)}${nodes(found)}</body>`;
}

export function document(
  list: ReadonlyArray<Renderer.ServerNode>,
  value: EmailHead.EmailHead,
): string {
  return `${doctype}<html dir="${escape(value.html.dir ?? 'ltr')}" lang="${escape(value.html.lang ?? 'en')}">${head(value)}${body(list, value)}</html>`;
}
