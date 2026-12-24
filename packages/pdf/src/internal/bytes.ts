// Ported from pdfkit's `PDFDocument`, `PDFReference`, `PDFPage`, `PDFOutline` and
// `StandardFont` and its file ID (lib/document.js, lib/reference.js, lib/page.js,
// lib/outline.js, lib/font.js, lib/font/standard.js, lib/security.js),
// MIT License, Copyright (c) 2014 Devon Govett.
// Ported from pdfkit's `JPEG` (lib/image/jpeg.js), MIT License, Copyright (c) 2014 Devon Govett.

import * as Base64 from 'effect/encoding/Base64';

export function owned(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
  return bytes.buffer instanceof ArrayBuffer
    ? new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    : new Uint8Array(bytes);
}

export function reasonOf(cause: unknown): string {
  const message = cause instanceof Error ? cause.message : String(cause);
  return message === '' ? 'an unknown error' : message;
}

export function dataUrlPrefix(uri: string): string {
  return uri.slice(0, uri.indexOf(',') + 1 || 32).slice(0, 48);
}

export function decodeBase64(text: string) {
  return Base64.decodeLenient(text.replaceAll(/\s+/gu, ''));
}

export function concat(chunks: ReadonlyArray<Uint8Array>) {
  const out = new Uint8Array(chunks.reduce((length, chunk) => length + chunk.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

export function byteAt(bytes: Uint8Array, index: number) {
  return bytes[index] ?? 0;
}

export function uint16(bytes: Uint8Array, index: number) {
  return (byteAt(bytes, index) << 8) | byteAt(bytes, index + 1);
}

export function uint32(bytes: Uint8Array, index: number) {
  return ((uint16(bytes, index) << 16) | uint16(bytes, index + 2)) >>> 0;
}
