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

export function textStarts(pdf: string) {
  let point = { x: 0, y: 0 };
  const saved: Array<typeof point> = [];
  const starts: Array<readonly [x: number, y: number]> = [];
  for (const [, move, operator] of pdf.matchAll(/^(?:1 0 0 1 (\S+ \S+) cm|(q|Q|BT))$/gmu)) {
    if (move !== undefined) {
      const [x = 0, y = 0] = move.split(' ').map(Number);
      point = { x: point.x + x, y: point.y + y };
    } else if (operator === 'q') {
      saved.push(point);
    } else if (operator === 'Q') {
      point = saved.pop() ?? point;
    } else {
      starts.push([Math.round(point.x), Math.round(point.y)]);
    }
  }
  return starts;
}

export function filledAreas(pdf: string) {
  let point = { x: 0, y: 0 };
  const saved: Array<typeof point> = [];
  const areas: Array<Readonly<Record<'left' | 'top' | 'right' | 'bottom', number>>> = [];
  const operators = /^(?:1 0 0 1 (\S+ \S+) cm|(q|Q)|(\S+ \S+ \S+ \S+) re\nf)$/gmu;
  for (const [, move, operator, box] of pdf.matchAll(operators)) {
    if (move !== undefined) {
      const [x = 0, y = 0] = move.split(' ').map(Number);
      point = { x: point.x + x, y: point.y + y };
    } else if (operator === 'q') {
      saved.push(point);
    } else if (operator === 'Q') {
      point = saved.pop() ?? point;
    } else if (box !== undefined) {
      const [x = 0, y = 0, width = 0, height = 0] = box.split(' ').map(Number);
      const left = point.x + x;
      const top = point.y + y;
      areas.push({ left, top, right: left + width, bottom: top + height });
    }
  }
  return areas;
}
