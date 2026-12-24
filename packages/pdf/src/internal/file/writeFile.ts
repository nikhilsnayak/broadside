// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - pdfkit: lib/document.js, lib/reference.js

import * as Digest from 'effect/crypto/Digest';
import * as Effect from 'effect/Effect';

import { concat } from '../bytes.ts';
import { deflate } from '../zlib.ts';
import { fileId } from './documentInfo.ts';
import type { Document } from './documentModel.ts';
import { documentObjects } from './documentObjects.ts';
import { type IndirectObject, type Dictionary, latin1, serializeValue } from './pdfSyntax.ts';

export interface Options {
  readonly compress: boolean;
}

function finishStream(object: IndirectObject, compress: boolean): Effect.Effect<IndirectObject> {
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

function serializeFile(objects: ReadonlyArray<IndirectObject>, trailer: Dictionary) {
  const chunks: Array<Uint8Array> = [];
  const objectOffsets = new Map<number, number>();
  let offset = 0;
  const push = (chunk: Uint8Array) => {
    chunks.push(chunk);
    offset += chunk.length;
  };
  const line = (text: string) => {
    push(latin1(`${text}\n`));
  };

  line('%PDF-1.3');
  line('%\u00FF\u00FF\u00FF\u00FF');
  for (const { ref, value, stream } of objects) {
    objectOffsets.set(ref.id, offset);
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

  const xrefOffset = offset;
  line('xref');
  line(`0 ${objects.length + 1}`);
  line('0000000000 65535 f ');
  for (let id = 1; id <= objects.length; id++) {
    const objectOffset = objectOffsets.get(id);
    if (objectOffset === undefined) {
      throw new Error(`object ${id} was never written`);
    }
    line(`${String(objectOffset).padStart(10, '0')} 00000 n `);
  }
  line('trailer');
  line(serializeValue(trailer));
  line('startxref');
  line(String(xrefOffset));
  line('%%EOF');
  return concat(chunks);
}

export const write = Effect.fnUntraced(function* (document: Document, options: Options) {
  const md5 = Digest.md5.implementation;
  if (md5 === undefined) {
    return yield* Effect.die(new Error('effect/crypto has no MD5 implementation'));
  }
  const { objects, catalog, info } = documentObjects(document);
  const id = fileId(md5, document.info);
  const finished = yield* Effect.forEach(
    objects,
    (object) => finishStream(object, options.compress),
    { concurrency: 1 },
  );

  return serializeFile(finished, {
    Size: finished.length + 1,
    Root: catalog,
    Info: info,
    ID: [id, id],
  });
});
