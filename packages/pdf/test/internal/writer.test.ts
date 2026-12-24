import { readFile } from 'node:fs/promises';

import type { Document, Info, Page } from '@broadside/pdf/internal/file/documentModel';
import { serializeValue } from '@broadside/pdf/internal/file/pdfSyntax';
import { write } from '@broadside/pdf/internal/file/writeFile';
import { assert, describe, it } from '@effect/vitest';
import * as Effect from 'effect/Effect';

import { latin1 } from '../utils/render.ts';

const creationDate = new Date(Date.UTC(2026, 0, 2, 3, 4, 5));
const info: Info = { Producer: 'test', Creator: 'test', CreationDate: creationDate };

function emptyPage(size: Page['size']): Page {
  return { size, userUnit: 1, content: ['q', 'q', 'Q', 'Q'], objects: [], destinations: [] };
}

const a4 = emptyPage([Math.fround(595.28), Math.fround(841.89)]);

const drawsLikeReactPdf = Effect.fnUntraced(function* (name: string, document: Partial<Document>) {
  const pdf = yield* write({ info, pages: [a4], outline: [], ...document }, { compress: false });
  const expected = yield* Effect.promise(() =>
    readFile(new URL(`../fixtures/writer-${name}.pdf`, import.meta.url)),
  );
  assert.strictEqual(latin1(pdf), latin1(expected));
});

function inflate(bytes: Uint8Array<ArrayBuffer>) {
  return Effect.promise(async () => {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
    return latin1(new Uint8Array(await new Response(stream).arrayBuffer()));
  });
}

describe("react-pdf 4.9.2's output, for empty pages drawn as react-pdf draws them", () => {
  it.effect('a blank page', () => drawsLikeReactPdf('blank', {}));

  it.effect('every metadata field', () =>
    drawsLikeReactPdf('metadata', {
      info: {
        ...info,
        Title: 'Invoice 42',
        Author: 'Ada Lovelace',
        Subject: 'Billing',
        Keywords: 'invoice, billing',
        ModificationDate: new Date(Date.UTC(2026, 1, 3, 4, 5, 6)),
      },
      lang: 'en-GB',
      pageMode: 'useOutlines',
      pageLayout: 'twoColumnRight',
    }),
  );

  it.effect('a title outside ASCII, as UTF-16', () =>
    drawsLikeReactPdf('unicode', { info: { ...info, Title: 'Résumé – naïve ☃' } }),
  );

  it.effect('escaped strings, UTF-16 code units that need escaping, and rounded numbers', () =>
    drawsLikeReactPdf('escaping', {
      info: { ...info, Title: 'a (b) \\ c\n\t)', Author: 'ü (x) \\', Keywords: 'Ĩ(尩)' },
      lang: 'x(y)',
      pages: [emptyPage([Math.fround(100.123456789), Math.fround(0.1 + 0.2)])],
    }),
  );

  it.effect('pages of different sizes', () =>
    drawsLikeReactPdf('pages', { pages: [a4, emptyPage([792, 612]), emptyPage([200, 300])] }),
  );
});

describe('compression', () => {
  it.effect('deflates content streams, which inflate to the uncompressed content', () =>
    Effect.gen(function* () {
      const bytes = yield* write({ info, pages: [a4], outline: [] }, { compress: true });
      const pdf = latin1(bytes);
      const match = /\/Length (\d+)\n\/Filter \/FlateDecode\n>>\nstream\n/u.exec(pdf);
      assert.isNotNull(match);
      const start = (match?.index ?? 0) + (match?.[0].length ?? 0);
      const length = Number(match?.[1]);
      const content = yield* inflate(bytes.subarray(start, start + length));
      assert.strictEqual(content, '1 0 0 -1 0 841.890015 cm\nq\nq\nQ\nQ\n');
      assert.strictEqual(pdf.slice(start + length, start + length + 11), '\nendstream\n');
    }),
  );
});

describe('names', () => {
  it('escape what would end or break them', () => {
    assert.strictEqual(serializeValue('Ünï/Sans #1'), '/#c3#9cn#c3#af#2fSans#20#231');
  });
});
