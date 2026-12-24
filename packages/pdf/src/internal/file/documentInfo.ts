// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - pdfkit: lib/document.js, lib/security.js

import type { Info } from './documentModel.ts';
import { type IndirectObject, type PdfRef, PdfString } from './pdfSyntax.ts';

const infoKeys = [
  'Producer',
  'Creator',
  'CreationDate',
  'Title',
  'Author',
  'Subject',
  'Keywords',
  'ModificationDate',
] as const satisfies ReadonlyArray<keyof Info>;

function infoEntries(info: Info) {
  return infoKeys.flatMap((key): ReadonlyArray<readonly [string, string | Date]> => {
    const value = info[key];
    return value === undefined ? [] : [[key, value]];
  });
}

export function fileId(md5: (data: Uint8Array) => Uint8Array, info: Info) {
  const lines = [
    String(info.CreationDate.getTime()),
    ...infoEntries(info).map(([key, value]) => `${key}: ${value.valueOf()}`),
  ];
  return md5(new TextEncoder().encode(lines.map((line) => `${line}\n`).join('')));
}

export function infoObjects(newRef: () => PdfRef, info: Info) {
  const ref = newRef();
  const objects: Array<IndirectObject> = [];
  const dictionary: Record<string, PdfRef> = {};
  for (const [key, value] of infoEntries(info)) {
    const valueRef = newRef();
    objects.push({
      ref: valueRef,
      value: typeof value === 'string' ? new PdfString(value) : value,
    });
    dictionary[key] = valueRef;
  }
  objects.push({ ref, value: dictionary });
  return { ref, objects };
}
