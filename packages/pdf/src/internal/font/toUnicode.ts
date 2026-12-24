// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - pdfkit: lib/font/embedded.js

export function hex(value: number) {
  return value.toString(16).padStart(4, '0');
}

function utf16(codePoints: ReadonlyArray<number>) {
  const text = String.fromCodePoint(...codePoints);
  return Array.from({ length: text.length }, (_, index) => hex(text.charCodeAt(index))).join(' ');
}

const rangeSize = 256;

export function toUnicode(codePointsByCode: ReadonlyArray<ReadonlyArray<number>>) {
  const entries = codePointsByCode.map((codePoints) => `<${utf16(codePoints)}>`);
  const ranges = Array.from({ length: Math.ceil(entries.length / rangeSize) }, (_, index) => {
    const start = index * rangeSize;
    const end = Math.min(start + rangeSize, entries.length);
    return `<${hex(start)}> <${hex(end - 1)}> [${entries.slice(start, end).join(' ')}]`;
  });
  return `/CIDInit /ProcSet findresource begin
12 dict begin
begincmap
/CIDSystemInfo <<
  /Registry (Adobe)
  /Ordering (UCS)
  /Supplement 0
>> def
/CMapName /Adobe-Identity-UCS def
/CMapType 2 def
1 begincodespacerange
<0000><ffff>
endcodespacerange
${ranges.length} beginbfrange
${ranges.join('\n')}
endbfrange
endcmap
CMapName currentdict /CMap defineresource pop
end
end
`;
}
