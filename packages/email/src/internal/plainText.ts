// Ported from react-email's `render/src/shared/utils/unstable-to-plain-text.ts`,
// MIT License, Copyright 2024 Plus Five Five, Inc.
import type { Renderer } from 'effect/ui';

import { roots, written } from './serializer.ts';

type INode = Exclude<Renderer.ServerNode, { readonly _tag: 'Range' }>;

type ITag = Extract<INode, { readonly _tag: 'Element' }>;

const SKIPPED_TAGS: ReadonlySet<string> = new Set([
  'img',
  'mso',
  'noscript',
  'script',
  'style',
  'template',
  'title',
]);

const WHITESPACE_RUN = /([ \t\n\r\f​]+)/u;

const WHITESPACE_ONLY = /^[ \t\n\r\f​]*$/u;

type BlockPrefix = { readonly first: string; readonly rest: string; readonly trim: boolean };

type Block = {
  readonly open: number;
  readonly close: number;
  readonly prefix?: BlockPrefix;
  readonly list?: true;
};

const TAG_BLOCKS: Readonly<Record<string, Block>> = {
  article: { open: 1, close: 1 },
  aside: { open: 1, close: 1 },
  blockquote: { open: 2, close: 2, prefix: { first: '> ', rest: '> ', trim: true } },
  div: { open: 1, close: 1 },
  footer: { open: 1, close: 1 },
  form: { open: 1, close: 1 },
  h1: { open: 3, close: 2 },
  h2: { open: 3, close: 2 },
  h3: { open: 3, close: 2 },
  h4: { open: 2, close: 2 },
  h5: { open: 2, close: 2 },
  h6: { open: 2, close: 2 },
  header: { open: 1, close: 1 },
  hr: { open: 2, close: 2 },
  main: { open: 1, close: 1 },
  nav: { open: 1, close: 1 },
  p: { open: 2, close: 2 },
  pre: { open: 2, close: 2 },
  section: { open: 1, close: 1 },
  table: { open: 2, close: 2 },
  td: { open: 1, close: 1 },
  th: { open: 1, close: 1 },
};

interface OpenBlock {
  readonly block: Block;
  readonly text: Array<string>;
  leading: number;
  stash: number;
  space: boolean;
}

interface OrderedList {
  next: number;
  readonly prefixLength: number;
  readonly nested: boolean;
}

interface WalkFrame {
  readonly parent: ITag | undefined;
  readonly children: ReadonlyArray<INode>;
  index: number;
  readonly pre: boolean;
  readonly opened: boolean;
  readonly anchor: Array<string> | undefined;
  readonly orderedList: OrderedList | undefined;
}

function attribute(node: ITag, name: string): string | undefined {
  return Object.entries(node.attrs).find(([key]) => key.toLowerCase() === name)?.[1];
}

function dialed(value: string): string {
  return value.replaceAll(/[^\d*#]/gu, '');
}

function showsNumber(text: string, href: string): boolean {
  const number = dialed(href);
  return /^tel:/iu.test(href) && number.length > 0 && dialed(text) === number;
}

export function plainText(tree: ReadonlyArray<Renderer.ServerNode>): string {
  const blocks: Array<OpenBlock> = [
    { block: { open: 0, close: 0 }, text: [], leading: 0, stash: 0, space: false },
  ];
  const anchors: Array<Array<string>> = [];
  const stack: Array<WalkFrame> = [
    {
      parent: undefined,
      children: roots(tree),
      index: 0,
      pre: false,
      opened: false,
      anchor: undefined,
      orderedList: undefined,
    },
  ];

  const top = (): OpenBlock => blocks.at(-1)!;

  const writeWord = (value: string): void => {
    const block = top();
    if (block.stash > 0) {
      block.text.push('\n'.repeat(block.stash));
    } else if (block.space && block.text.length > 0 && !block.text.at(-1)!.endsWith('\n')) {
      block.text.push(' ');
    }
    block.stash = 0;
    block.space = false;
    block.text.push(value);
  };

  const enterNode = (node: INode, frame: WalkFrame): void => {
    if (node._tag === 'Text') {
      if (frame.pre) {
        if (node.text.length > 0) {
          for (const anchor of anchors) {
            anchor.push(node.text);
          }
          writeWord(node.text);
        }
      } else {
        node.text.split(WHITESPACE_RUN).forEach((segment, index) => {
          if (segment.length === 0) {
            return;
          }
          if (index % 2 === 1) {
            top().space = true;
          } else {
            for (const anchor of anchors) {
              anchor.push(segment);
            }
            writeWord(segment);
          }
        });
      }
      return;
    }
    const children = roots(node.children);
    if (
      SKIPPED_TAGS.has(node.tag) ||
      attribute(node, 'data-skip-in-text') === 'true' ||
      ((node.tag === 'ul' || node.tag === 'ol') &&
        children.every((child) => child._tag === 'Text' && WHITESPACE_ONLY.test(child.text)))
    ) {
      return;
    }

    const parentTag = frame.parent?.tag;

    let block: Block | undefined = TAG_BLOCKS[node.tag];
    let orderedList: OrderedList | undefined;
    if (node.tag === 'ul') {
      const breaks = parentTag === 'li' ? 1 : 2;
      block = { open: breaks, close: breaks, list: true };
    } else if (node.tag === 'li' && parentTag === 'ul') {
      const grandparent = stack.at(-2)?.parent;
      const inNestedList = grandparent?.tag === 'li';
      block = {
        open: 1,
        close: 1,
        prefix: inNestedList
          ? { first: '* ', rest: '  ', trim: false }
          : { first: ' * ', rest: '   ', trim: false },
      };
    } else if (node.tag === 'ol') {
      const nested = parentTag === 'li';
      const parsedStart = Number.parseInt(attribute(node, 'start') ?? '1', 10);
      const start = Number.isNaN(parsedStart) ? 1 : parsedStart;
      const itemCount = children.filter(
        (child) => child._tag === 'Element' && child.tag === 'li',
      ).length;
      let prefixLength = 0;
      for (let index = start; index < start + itemCount; index++) {
        prefixLength = Math.max(prefixLength, `${nested ? '' : ' '}${index}. `.length);
      }
      const breaks = nested ? 1 : 2;
      block = { open: breaks, close: breaks, list: true };
      orderedList = { next: start, prefixLength, nested };
    } else if (node.tag === 'li' && parentTag === 'ol' && frame.orderedList !== undefined) {
      const list = frame.orderedList;
      const prefix = `${list.nested ? '' : ' '}${list.next++}. `.padEnd(list.prefixLength);
      block = {
        open: 1,
        close: 1,
        prefix: { first: prefix, rest: ' '.repeat(list.prefixLength), trim: false },
      };
    }

    if (block !== undefined) {
      blocks.push({ block, text: [], leading: block.open, stash: 0, space: false });
    }

    if (node.tag === 'hr') {
      writeWord('-'.repeat(40));
    } else if (node.tag === 'br') {
      top().space = false;
      top().text.push('\n');
    }

    const anchor = node.tag === 'a' ? [] : undefined;
    if (anchor !== undefined) {
      anchors.push(anchor);
    }

    stack.push({
      parent: node,
      children,
      index: 0,
      pre: frame.pre || node.tag === 'pre',
      opened: block !== undefined,
      anchor,
      orderedList,
    });
  };

  const closeBlock = (): void => {
    const child = blocks.pop()!;
    const parent = top();

    let content = child.text.join('');
    const prefix = child.block.prefix;
    if (prefix !== undefined) {
      const trimmed = prefix.trim ? content.replaceAll(/^\n+|\n+$/gu, '') : content;
      content = prefix.first + trimmed.replaceAll('\n', `\n${prefix.rest}`);
    }

    const breaks = Math.max(parent.stash, child.leading);
    if (parent.text.length > 0) {
      parent.text.push('\n'.repeat(breaks));
      if (content.length > 0) {
        parent.text.push(content);
      }
    } else {
      if (content.length > 0) {
        parent.text.push(content);
      }
      parent.leading = breaks;
    }
    parent.stash =
      child.block.list === true ? child.block.close : Math.max(child.stash, child.block.close);
  };

  const exitElement = (element: ITag | undefined, frame: WalkFrame): void => {
    if (element === undefined) {
      return;
    }

    if (frame.anchor !== undefined) {
      anchors.pop();
      const raw = (attribute(element, 'href') ?? '').trim();
      const href = written('a', 'href', raw) ? raw.replace(/^mailto:/u, '') : '';
      if (href.length > 0 && !href.startsWith('#')) {
        const anchorText = frame.anchor.join('');
        if (anchorText !== href && !showsNumber(anchorText, href)) {
          if (anchorText.length > 0) {
            top().space = true;
          }
          writeWord(href);
        }
      }
    }

    if (frame.opened) {
      closeBlock();
    }
  };

  while (stack.length > 0) {
    const frame = stack.at(-1)!;
    const node = frame.children[frame.index];
    if (node === undefined) {
      stack.pop();
      exitElement(frame.parent, frame);
      continue;
    }
    frame.index += 1;
    enterNode(node, frame);
  }

  return blocks[0]!.text.join('');
}
