// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-email: packages/render/src/shared/utils/unstable-to-plain-text.ts

import type { Renderer } from 'effect/ui';

import { isAttributeWritten } from './htmlNodes.ts';
import { attributeOf, type ElementNode, type RangelessNode, withoutRanges } from './serverNode.ts';
import { openingBlock, type List, listOf } from './textBlocks.ts';
import { isBlank, TextWriter } from './textWriter.ts';

interface Parent {
  readonly tag: string | undefined;
  readonly preformatted: boolean;
  readonly list: List | undefined;
}

type Step =
  | { readonly _tag: 'Enter'; readonly node: RangelessNode; readonly parent: Parent }
  | {
      readonly _tag: 'Leave';
      readonly element: ElementNode;
      readonly opensBlock: boolean;
      readonly firstWord: number;
    };

const skippedTags: ReadonlySet<string> = new Set([
  'img',
  'mso',
  'noscript',
  'script',
  'style',
  'template',
  'title',
]);

const horizontalRule = '-'.repeat(40);

function isSkipped(element: ElementNode, children: ReadonlyArray<RangelessNode>): boolean {
  const isList = element.tag === 'ul' || element.tag === 'ol';
  return (
    skippedTags.has(element.tag) ||
    attributeOf(element, 'data-skip-in-text') === 'true' ||
    (isList && children.every((child) => child._tag === 'Text' && isBlank(child.text)))
  );
}

function dialed(value: string): string {
  return value.replaceAll(/[^\d*#]/gu, '');
}

function showsNumber(text: string, href: string): boolean {
  const number = dialed(href);
  return /^tel:/iu.test(href) && number !== '' && dialed(text) === number;
}

function writeLinkUrl(writer: TextWriter, link: ElementNode, text: string): void {
  const url = (attributeOf(link, 'href') ?? '').trim();
  if (!isAttributeWritten('a', 'href', url)) {
    return;
  }
  const href = url.replace(/^mailto:/u, '');
  if (href === '' || href.startsWith('#') || href === text || showsNumber(text, href)) {
    return;
  }
  if (text !== '') {
    writer.space();
  }
  writer.insert(href);
}

export function plainText(tree: ReadonlyArray<Renderer.ServerNode>): string {
  const writer = new TextWriter();
  const steps: Array<Step> = [];

  const enterEach = (nodes: ReadonlyArray<RangelessNode>, parent: Parent): void => {
    for (const node of nodes.toReversed()) {
      steps.push({ _tag: 'Enter', node, parent });
    }
  };

  const enterElement = (element: ElementNode, parent: Parent): void => {
    const children = withoutRanges(element.children);
    if (isSkipped(element, children)) {
      return;
    }
    const list = listOf(element, children, parent.tag);
    const block = openingBlock(element.tag, list, parent.list);
    if (block !== undefined) {
      writer.open(block);
    }
    if (element.tag === 'hr') {
      writer.insert(horizontalRule);
    } else if (element.tag === 'br') {
      writer.lineBreak();
    }
    steps.push({
      _tag: 'Leave',
      element,
      opensBlock: block !== undefined,
      firstWord: writer.wordCount,
    });
    const preformatted = parent.preformatted || element.tag === 'pre';
    enterEach(children, { tag: element.tag, preformatted, list });
  };

  const leaveElement = ({
    element,
    firstWord,
    opensBlock,
  }: Extract<Step, { readonly _tag: 'Leave' }>): void => {
    if (element.tag === 'a') {
      writeLinkUrl(writer, element, writer.wordsFrom(firstWord));
    }
    if (opensBlock) {
      writer.close();
    }
  };

  enterEach(withoutRanges(tree), { tag: undefined, preformatted: false, list: undefined });
  for (let step = steps.pop(); step !== undefined; step = steps.pop()) {
    if (step._tag === 'Leave') {
      leaveElement(step);
    } else if (step.node._tag === 'Element') {
      enterElement(step.node, step.parent);
    } else if (step.parent.preformatted) {
      writer.preformatted(step.node.text);
    } else {
      writer.collapsed(step.node.text);
    }
  }
  return writer.finish();
}
