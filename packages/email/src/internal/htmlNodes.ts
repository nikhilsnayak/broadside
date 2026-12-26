// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - Effect: packages/effect/src/ui/html/internal/server.ts
// - React: packages/react-dom-bindings/src/server/ReactFizzConfigDOM.js,
//   packages/react-dom-bindings/src/server/escapeTextForBrowser.js,
//   packages/react-dom-bindings/src/shared/isAttributeNameSafe.js

import type { Renderer } from 'effect/ui';

import * as rawText from './rawText.ts';
import type { ElementNode } from './serverNode.ts';
import { blockedAttribute } from './url.ts';

const htmlVoidTags: ReadonlySet<string> = new Set([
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

const needsEscaping = /["&'<>]/u;

export function escape(text: string): string {
  if (!needsEscaping.test(text)) {
    return text;
  }
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

const validName =
  // oxlint-disable-next-line no-misleading-character-class -- XML's name characters include joiners
  /^[:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD][:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\-.0-9\u00B7\u0300-\u036F\u203F-\u2040]*$/u;

export function isAttributeWritten(tag: string, name: string, value: string): boolean {
  const isEventHandler = name.length > 2 && /^on/iu.test(name);
  const isEmptyUrl = value === '' && (name === 'src' || (name === 'href' && tag !== 'a'));
  return validName.test(name) && !isEventHandler && !isEmptyUrl && !blockedAttribute(name, value);
}

export function writeAttributes(tag: string, attrs: Readonly<Record<string, string>>): string {
  return Object.entries(attrs)
    .filter(([name, value]) => isAttributeWritten(tag, name, value))
    .map(([name, value]) => ` ${name}="${escape(value)}"`)
    .join('');
}

type Audience = 'everyone' | 'outlook';

export function writeNodes(
  nodes: ReadonlyArray<Renderer.ServerNode>,
  audience: Audience = 'everyone',
): string {
  let html = '';
  for (const node of nodes) {
    html += writeNode(node, audience);
  }
  return html;
}

function textOf(nodes: ReadonlyArray<Renderer.ServerNode>): string {
  return nodes.map((node) => (node._tag === 'Text' ? node.text : textOf(node.children))).join('');
}

const textOnlyWriters: ReadonlyMap<string, (text: string) => string> = new Map([
  ['style', rawText.style],
  ['script', rawText.script],
  ['title', escape],
  ['textarea', escape],
]);

function writeContent({ children, tag }: ElementNode, audience: Audience): string {
  const writeText = textOnlyWriters.get(tag);
  const content =
    writeText === undefined ? writeNodes(children, audience) : writeText(textOf(children));
  return newlineTags.has(tag) && content.startsWith('\n') ? `\n${content}` : content;
}

function writeNode(node: Renderer.ServerNode, audience: Audience): string {
  switch (node._tag) {
    case 'Text': {
      return escape(node.text);
    }
    case 'Range': {
      return writeNodes(node.children, audience);
    }
    case 'Element': {
      if (node.tag === 'mso') {
        const content = writeNodes(node.children, 'outlook');
        return audience === 'outlook' ? content : `<!--[if mso]>${content}<![endif]-->`;
      }
      const open = `<${node.tag}${writeAttributes(node.tag, node.attrs)}`;
      return htmlVoidTags.has(node.tag)
        ? `${open}/>`
        : `${open}>${writeContent(node, audience)}</${node.tag}>`;
    }
  }
}
