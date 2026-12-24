// Ported from pdfkit's `PDFObject`, `PDFTree`, `PDFNameTree` and binary helpers
// (lib/object.js, lib/tree.js, lib/name_tree.js, lib/binary.js), MIT License,
// Copyright (c) 2014 Devon Govett.
// Ported from pdfkit's `PDFDocument`, `PDFReference`, `PDFPage`, `PDFOutline` and
// `StandardFont` and its file ID (lib/document.js, lib/reference.js, lib/page.js,
// lib/outline.js, lib/font.js, lib/font/standard.js, lib/security.js),
// MIT License, Copyright (c) 2014 Devon Govett.

export class PdfString {
  readonly value: string;

  constructor(value: string) {
    this.value = value;
  }
}

export class PdfRef {
  readonly id: number;

  constructor(id: number) {
    this.id = id;
  }
}

export class NameTree {
  readonly entries: ReadonlyArray<readonly [string, Value]>;

  constructor(entries: ReadonlyArray<readonly [string, Value]>) {
    this.entries = entries;
  }
}

export type Value =
  | string
  | number
  | boolean
  | null
  | Date
  | Uint8Array
  | PdfString
  | PdfRef
  | NameTree
  | ReadonlyArray<Value>
  | Dictionary;

export interface Dictionary {
  readonly [key: string]: Value | undefined;
}

const escapes: Record<string, string> = {
  '\n': '\\n',
  '\r': '\\r',
  '\t': '\\t',
  '\b': '\\b',
  '\f': '\\f',
  '\\': '\\\\',
  '(': '\\(',
  ')': '\\)',
};

function pad(value: number, length: number) {
  return String(value).padStart(length, '0');
}

function hex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function latin1(text: string) {
  const bytes = new Uint8Array(text.length);
  for (let index = 0; index < text.length; index++) {
    bytes[index] = text.charCodeAt(index) & 0xff;
  }
  return bytes;
}

function utf16be(text: string) {
  let out = '\u00FE\u00FF';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    out += String.fromCharCode(code >> 8, code & 0xff);
  }
  return out;
}

function literal(text: string) {
  const unicode = Array.from(text).some((char) => char.charCodeAt(0) > 0x7f);
  const bytes = unicode ? utf16be(text) : text;
  return `(${bytes.replaceAll(/[\n\r\t\b\f()\\]/gu, (char) => escapes[char] ?? char)})`;
}

function date(value: Date) {
  return (
    `(D:${pad(value.getUTCFullYear(), 4)}${pad(value.getUTCMonth() + 1, 2)}${pad(value.getUTCDate(), 2)}` +
    `${pad(value.getUTCHours(), 2)}${pad(value.getUTCMinutes(), 2)}${pad(value.getUTCSeconds(), 2)}Z)`
  );
}

export function formatNumber(value: number) {
  if (value > -1e21 && value < 1e21) {
    return Math.round(value * 1e6) / 1e6;
  }
  throw new Error(`unsupported number: ${value}`);
}

function nameTree(tree: NameTree) {
  const entries = tree.entries.toSorted(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const first = entries[0];
  const last = entries.at(-1);
  const limits =
    entries.length > 1 && first !== undefined && last !== undefined
      ? [`  /Limits ${serializeValue([new PdfString(first[0]), new PdfString(last[0])])}`]
      : [];
  const names = entries.map(
    ([key, value]) => `    ${serializeValue(new PdfString(key))} ${serializeValue(value)}`,
  );
  return ['<<', ...limits, '  /Names [', ...names, ']', '>>'].join('\n');
}

const special = /[^!-~]|[#%()<>[\]{}/]/gu;

function name(value: string) {
  return `/${value.replaceAll(special, (char) =>
    Array.from(
      new TextEncoder().encode(char),
      (byte) => `#${byte.toString(16).padStart(2, '0')}`,
    ).join(''),
  )}`;
}

export function serializeValue(value: Value): string {
  if (typeof value === 'string') {
    return name(value);
  }
  if (typeof value === 'number') {
    return String(formatNumber(value));
  }
  if (typeof value === 'boolean' || value === null) {
    return String(value);
  }
  if (value instanceof PdfString) {
    return literal(value.value);
  }
  if (value instanceof PdfRef) {
    return `${value.id} 0 R`;
  }
  if (value instanceof Date) {
    return date(value);
  }
  if (value instanceof Uint8Array) {
    return `<${hex(value)}>`;
  }
  if (value instanceof NameTree) {
    return nameTree(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map(serializeValue).join(' ')}]`;
  }
  return [
    '<<',
    ...Object.entries(value).flatMap(([key, entry]) =>
      entry === undefined ? [] : [`/${key} ${serializeValue(entry)}`],
    ),
    '>>',
  ].join('\n');
}

export type IndirectObject =
  | { readonly ref: PdfRef; readonly value: Value; readonly stream?: undefined }
  | { readonly ref: PdfRef; readonly value: Dictionary; readonly stream: Uint8Array<ArrayBuffer> };
