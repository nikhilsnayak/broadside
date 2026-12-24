export function pageCount(pdf: string) {
  return pdf.match(/\/Type \/Page\n/gu)?.length ?? 0;
}

export function glyphCodes(pdf: string) {
  return Array.from(pdf.matchAll(/<([0-9a-f]*)>/gu), ([, hex]) => hex).join('');
}

export function baseFonts(pdf: string) {
  return Array.from(
    pdf.matchAll(/\/Subtype \/Type[01]\n\/BaseFont \/(\S+)/gu),
    ([, name = '']) => name,
  );
}

export function firstBookmarkTarget(pdf: string) {
  return pdf.match(/\/XYZ [^\]]+/u)?.[0];
}

export function filledBoxes(pdf: string) {
  return Array.from(pdf.matchAll(/^(\S+ \S+ \S+ \S+) re\nf$/gmu), ([, box = '']) => box);
}

export function mediaBoxes(pdf: string) {
  return Array.from(pdf.matchAll(/MediaBox \[([^\]]*)\]/gu), ([, box = '']) => box);
}
