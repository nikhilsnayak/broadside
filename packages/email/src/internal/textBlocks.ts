// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-email: packages/render/src/shared/utils/unstable-to-plain-text.ts

import { attributeOf, type ElementNode, type RangelessNode } from './serverNode.ts';

interface Breaks {
  readonly breaksBefore: number;
  readonly breaksAfter: number;
}

interface PlainBlock extends Breaks {
  readonly _tag: 'Plain';
}

interface QuoteBlock extends Breaks {
  readonly _tag: 'Quote';
}

interface ListBlock extends Breaks {
  readonly _tag: 'List';
}

interface ItemBlock extends Breaks {
  readonly _tag: 'Item';
  readonly marker: string;
  readonly indent: number;
}

export type Block = PlainBlock | QuoteBlock | ListBlock | ItemBlock;

interface BulletedList {
  readonly _tag: 'Bulleted';
  readonly nested: boolean;
}

interface NumberedList {
  readonly _tag: 'Numbered';
  readonly nested: boolean;
  readonly markerWidth: number;
  nextNumber: number;
}

export type List = BulletedList | NumberedList;

const line: Block = { _tag: 'Plain', breaksBefore: 1, breaksAfter: 1 };
const paragraph: Block = { _tag: 'Plain', breaksBefore: 2, breaksAfter: 2 };
const title: Block = { _tag: 'Plain', breaksBefore: 3, breaksAfter: 2 };
const quote: Block = { _tag: 'Quote', breaksBefore: 2, breaksAfter: 2 };

const tagBlocks: Readonly<Record<string, Block>> = {
  article: line,
  aside: line,
  blockquote: quote,
  div: line,
  footer: line,
  form: line,
  h1: title,
  h2: title,
  h3: title,
  h4: paragraph,
  h5: paragraph,
  h6: paragraph,
  header: line,
  hr: paragraph,
  main: line,
  nav: line,
  p: paragraph,
  pre: paragraph,
  section: line,
  table: paragraph,
  td: line,
  th: line,
};

function numberMarker(number: number, nested: boolean): string {
  return `${nested ? '' : ' '}${number}. `;
}

function numberedList(
  element: ElementNode,
  children: ReadonlyArray<RangelessNode>,
  nested: boolean,
): NumberedList {
  const parsedStart = Number.parseInt(attributeOf(element, 'start') ?? '1', 10);
  const start = Number.isNaN(parsedStart) ? 1 : parsedStart;
  const itemCount = children.filter(
    (child) => child._tag === 'Element' && child.tag === 'li',
  ).length;
  let markerWidth = 0;
  for (let number = start; number < start + itemCount; number++) {
    markerWidth = Math.max(markerWidth, numberMarker(number, nested).length);
  }
  return { _tag: 'Numbered', nested, markerWidth, nextNumber: start };
}

export function listOf(
  element: ElementNode,
  children: ReadonlyArray<RangelessNode>,
  parentTag: string | undefined,
): List | undefined {
  const nested = parentTag === 'li';
  switch (element.tag) {
    case 'ul': {
      return { _tag: 'Bulleted', nested };
    }
    case 'ol': {
      return numberedList(element, children, nested);
    }
    default: {
      return undefined;
    }
  }
}

function nextItem(list: List): ItemBlock {
  if (list._tag === 'Bulleted') {
    const marker = list.nested ? '* ' : ' * ';
    return { _tag: 'Item', breaksBefore: 1, breaksAfter: 1, marker, indent: marker.length };
  }
  const marker = numberMarker(list.nextNumber, list.nested).padEnd(list.markerWidth);
  list.nextNumber++;
  return { _tag: 'Item', breaksBefore: 1, breaksAfter: 1, marker, indent: list.markerWidth };
}

export function openingBlock(
  tag: string,
  list: List | undefined,
  parentList: List | undefined,
): Block | undefined {
  if (list !== undefined) {
    const breaks = list.nested ? 1 : 2;
    return { _tag: 'List', breaksBefore: breaks, breaksAfter: breaks };
  }
  if (tag === 'li' && parentList !== undefined) {
    return nextItem(parentList);
  }
  return tagBlocks[tag];
}

export function layOut(block: Block, content: string): string {
  switch (block._tag) {
    case 'Quote': {
      return `> ${content.replaceAll(/^\n+|\n+$/gu, '').replaceAll('\n', '\n> ')}`;
    }
    case 'Item': {
      return block.marker + content.replaceAll('\n', `\n${' '.repeat(block.indent)}`);
    }
    case 'Plain':
    case 'List': {
      return content;
    }
  }
}
