// Ported from react-pdf's apps/examples/src/examples/page-wrap, MIT License, Copyright (c) 2017-present Diego Muracciole.
import { Pdf } from '@broadside/pdf';
import * as Schema from 'effect/Schema';

import { images } from '../shared/images.ts';
import { metadata } from '../shared/metadata.ts';
import chapters from './chapters.json' with { type: 'json' };
import { styles } from './styles.ts';

const hr = (h: Pdf.H<never>) => h.view.style(styles.hr);

const chapterHeading = (h: Pdf.H<never>, number: string, title: string, breakBefore: boolean) =>
  h.view
    .props({ break: breakBefore })
    .style(styles.chapterHeading)
    .children(
      h.text.style(styles.chapterNumber).children(number),
      h.view.style(styles.chapterRule),
      h.text.style(styles.chapterTitle).children(title),
      h.view.style(styles.chapterRule),
    );

export const PageWrap = Pdf.component({
  name: 'PageWrap',
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: {},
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
          chapterHeading(h, chapter.number, chapter.title, index > 0),

          h.image
            .props({ src: index % 2 === 0 ? images.landscape : images.dusk })
            .style(styles.chapterImage),

          ...chapter.paragraphs.map((paragraph) => h.text.style(styles.text).children(paragraph)),
        ]),

        h.text
          .props({
            fixed: true,
            render: (page) =>
              page._tag === 'Final' ? `${page.pageNumber} / ${page.totalPages}` : '',
          })
          .style(styles.pageNumber),
      ),
    ),
});
