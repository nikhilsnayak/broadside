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
