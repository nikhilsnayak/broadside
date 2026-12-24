// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-email: packages/render/src/shared/utils/unstable-to-plain-text.ts

import { type Block, layOut } from './textBlocks.ts';

const whitespaceOrWord = /[ \t\n\r\f\u200B]+|[^ \t\n\r\f\u200B]+/gu;

const blank = /^[ \t\n\r\f\u200B]*$/u;

export function isBlank(text: string): boolean {
  return blank.test(text);
}

interface OpenBlock {
  readonly block: Block;
  readonly pieces: Array<string>;
  breaksBefore: number;
  pendingBreaks: number;
  spacePending: boolean;
}

function openBlock(block: Block): OpenBlock {
  return {
    block,
    pieces: [],
    breaksBefore: block.breaksBefore,
    pendingBreaks: 0,
    spacePending: false,
  };
}

export class TextWriter {
  readonly #root = openBlock({ _tag: 'Plain', breaksBefore: 0, breaksAfter: 0 });
  readonly #parents: Array<OpenBlock> = [];
  readonly #templateWords: Array<string> = [];
  #current = this.#root;

  get wordCount(): number {
    return this.#templateWords.length;
  }

  wordsFrom(index: number): string {
    return this.#templateWords.slice(index).join('');
  }

  collapsed(text: string): void {
    for (const run of text.match(whitespaceOrWord) ?? []) {
      if (isBlank(run)) {
        this.space();
      } else {
        this.preformatted(run);
      }
    }
  }

  preformatted(text: string): void {
    if (text !== '') {
      this.#templateWords.push(text);
      this.insert(text);
    }
  }

  insert(text: string): void {
    const { pendingBreaks, pieces, spacePending } = this.#current;
    if (pendingBreaks > 0) {
      pieces.push('\n'.repeat(pendingBreaks));
    } else if (spacePending && pieces.length > 0 && !pieces.at(-1)!.endsWith('\n')) {
      pieces.push(' ');
    }
    pieces.push(text);
    this.#current.pendingBreaks = 0;
    this.#current.spacePending = false;
  }

  space(): void {
    this.#current.spacePending = true;
  }

  lineBreak(): void {
    this.#current.spacePending = false;
    this.#current.pieces.push('\n');
  }

  open(block: Block): void {
    this.#parents.push(this.#current);
    this.#current = openBlock(block);
  }

  close(): void {
    const closed = this.#current;
    const parent = this.#parents.pop()!;
    const breaks = Math.max(parent.pendingBreaks, closed.breaksBefore);
    if (parent.pieces.length > 0) {
      parent.pieces.push('\n'.repeat(breaks));
    } else {
      parent.breaksBefore = breaks;
    }
    const content = layOut(closed.block, closed.pieces.join(''));
    if (content !== '') {
      parent.pieces.push(content);
    }
    parent.pendingBreaks =
      closed.block._tag === 'List'
        ? closed.block.breaksAfter
        : Math.max(closed.pendingBreaks, closed.block.breaksAfter);
    this.#current = parent;
  }

  finish(): string {
    return this.#root.pieces.join('');
  }
}
