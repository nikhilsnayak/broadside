import type { Pdf } from '@broadside/pdf';
import * as Effect from 'effect/Effect';

import { filledAreas, filledBoxes, glyphCodes, pageCount, textStarts } from './read.ts';
import { render } from './render.ts';

export const red = { backgroundColor: 'red' };
export const blue = { backgroundColor: 'blue' };
export const rowStyle = { flexDirection: 'row' } as const;

export function words(count: number) {
  return Array.from({ length: count }, () => 'word').join(' ');
}

export function drawnIn(
  props: Pdf.PageProps,
  children: (h: Pdf.H<never>) => ReadonlyArray<Pdf.NoTextInput<never>>,
  pageStyle: Pdf.Style = {},
) {
  return render((h) =>
    h.document.children(
      h.page
        .props(props)
        .style({ padding: 20, fontSize: 10, lineHeight: 1, hyphens: 'none', ...pageStyle })
        .children(...children(h)),
    ),
  ).pipe(
    Effect.map((pdf) => ({
      get boxes() {
        return filledBoxes(pdf);
      },
      get boxesByPage() {
        return pdf
          .split('endstream')
          .map(filledBoxes)
          .filter((boxes) => boxes.length > 0);
      },
      get text() {
        return textStarts(pdf);
      },
      get textByPage() {
        return pdf
          .split('endstream')
          .map(textStarts)
          .filter((starts) => starts.length > 0);
      },
      get colors() {
        return new Set(pdf.match(/^\S+ \S+ \S+ scn$/gmu));
      },
      get pages() {
        return pageCount(pdf);
      },
      get letters() {
        return (glyphCodes(pdf).match(/../gu) ?? []).filter((code) => code !== '20').length;
      },
      get layers() {
        return pdf
          .split('endstream')
          .map((page) => ({ areas: filledAreas(page), starts: textStarts(page) }));
      },
    })),
  );
}
