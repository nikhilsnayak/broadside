import { crc32, deflateSync } from 'node:zlib';

export function pngChunk(type: string, body: Iterable<number>) {
  const content = Buffer.from([...Buffer.from(type), ...body]);
  const chunk = Buffer.alloc(content.length + 8);
  chunk.writeUInt32BE(content.length - 4, 0);
  chunk.set(content, 4);
  chunk.writeUInt32BE(crc32(content), content.length + 4);
  return chunk;
}

export function pngFile(
  header: ReadonlyArray<number>,
  chunks: ReadonlyArray<Buffer>,
  scanlines: ReadonlyArray<number>,
) {
  return new Uint8Array(
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      pngChunk('IHDR', header),
      ...chunks,
      pngChunk('IDAT', deflateSync(Uint8Array.from(scanlines))),
      pngChunk('IEND', []),
    ]),
  );
}
