// Ported from pdfkit's `PDFDocument`, `PDFReference`, `PDFPage`, `PDFOutline` and
// `StandardFont` and its file ID (lib/document.js, lib/reference.js, lib/page.js,
// lib/outline.js, lib/font.js, lib/font/standard.js, lib/security.js),
// MIT License, Copyright (c) 2014 Devon Govett.

import * as Digest from 'effect/crypto/Digest';
import * as Effect from 'effect/Effect';

import { concat } from '../bytes.ts';
import { deflate } from '../zlib.ts';
import type { Document } from './documentModel.ts';
import { documentObjects, fileId } from './documentObjects.ts';
import { type IndirectObject, type Dictionary, latin1, serializeValue } from './pdfSyntax.ts';

export interface Options {
  readonly compress: boolean;
}

function finish(object: IndirectObject, compress: boolean): Effect.Effect<IndirectObject> {
  if (object.stream === undefined) {
    return Effect.succeed(object);
  }
  const { ref, value, stream } = object;
  const deflated = compress && value.Filter === undefined;
  return (deflated ? deflate(stream) : Effect.succeed(stream)).pipe(
    Effect.map((bytes) => ({
      ref,
      value: { ...value, Length: bytes.length, Filter: deflated ? 'FlateDecode' : value.Filter },
      stream: bytes,
    })),
  );
}

function serialize(written: ReadonlyArray<IndirectObject>, trailer: Dictionary) {
  const out: Array<Uint8Array> = [];
  let offset = 0;
  const push = (chunk: Uint8Array) => {
    out.push(chunk);
    offset += chunk.length;
  };
  const line = (text: string) => {
    push(latin1(`${text}\n`));
  };
  const offsets: Array<number | undefined> = Array.from({ length: written.length + 1 });

  line('%PDF-1.3');
  line('%\u00FF\u00FF\u00FF\u00FF');
  for (const { ref, value, stream } of written) {
    offsets[ref.id] = offset;
    line(`${ref.id} 0 obj`);
    line(serializeValue(value));
    if (stream !== undefined) {
      line('stream');
      push(stream);
      line('');
      line('endstream');
    }
    line('endobj');
  }

  const xref = offset;
  line('xref');
  line(`0 ${written.length + 1}`);
  line('0000000000 65535 f ');
  for (let id = 1; id <= written.length; id++) {
    const at = offsets[id];
    if (at === undefined) {
      throw new Error(`object ${id} was never written`);
    }
    line(`${String(at).padStart(10, '0')} 00000 n `);
  }
  line('trailer');
  line(serializeValue(trailer));
  line('startxref');
  line(String(xref));
  line('%%EOF');
  return concat(out);
}

export const write = Effect.fnUntraced(function* (document: Document, options: Options) {
  const md5 = Digest.md5.implementation;
  if (md5 === undefined) {
    return yield* Effect.die(new Error('effect/crypto has no MD5 implementation'));
  }
  const { written, root, info, entries } = documentObjects(document);
  const id = fileId(md5, document.info, entries);
  const finished = yield* Effect.forEach(written, (object) => finish(object, options.compress), {
    concurrency: 1,
  });

  return serialize(finished, { Size: finished.length + 1, Root: root, Info: info, ID: [id, id] });
});
