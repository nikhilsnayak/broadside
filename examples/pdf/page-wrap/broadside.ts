// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/page-wrap

import { Pdf } from '@broadside/pdf';
import { PageNumber } from '@broadside/pdf/kit';

import { images } from '../shared/images.ts';
import { metadata } from '../shared/metadata.ts';
import chapters from './chapters.json' with { type: 'json' };
import { styles } from './styles.ts';

function hr(h: Pdf.H<never>) {
  return h.view.style(styles.hr);
}

function chapterHeading(
  h: Pdf.H<never>,
  { number, title }: { readonly number: string; readonly title: string },
  breakBefore: boolean,
) {
  return h.view
    .props({ break: breakBefore })
    .style(styles.chapterHeading)
    .children(
      h.text.style(styles.chapterNumber).children(number),
      h.view.style(styles.chapterRule),
      h.text.style(styles.chapterTitle).children(title),
      h.view.style(styles.chapterRule),
    );
}

export const PageWrap = Pdf.template({ name: 'PageWrap' }).make({
  view: (h) =>
    h.document.props(metadata).children(
      h.page.style(styles.body).children(
        h.text.props({ fixed: true }).style(styles.header).children('Don Quijote de la Mancha'),

        h.view
          .style(styles.titleBlock)
          .children(
            h.text.style(styles.title).children('Don Quijote de la Mancha'),
            hr(h),
            h.text.style(styles.author).children('Miguel de Cervantes'),
          ),

        ...chapters.flatMap((chapter, index) => [
          chapterHeading(h, chapter, index > 0),

          h.image
            .props({ src: index % 2 === 0 ? images.landscape : images.dusk })
            .style(styles.chapterImage),

          ...chapter.paragraphs.map((paragraph) => h.text.style(styles.text).children(paragraph)),
        ]),

        PageNumber(h).style(styles.pageNumber),
      ),
    ),
});
