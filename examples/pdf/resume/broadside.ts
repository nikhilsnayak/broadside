// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/resume

import { Pdf } from '@broadside/pdf';

import { images } from '../shared/images.ts';
import { metadata } from '../shared/metadata.ts';
import { experienceData, type Layout, skills } from './data.ts';
import { styles } from './styles.ts';

function title(h: Pdf.H<never>, text: string) {
  return h.text.style(styles.title).children(text);
}

function item(h: Pdf.H<never>, text: string) {
  return h.view
    .style(styles.item)
    .children(
      h.text.style(styles.bulletPoint).children('•'),
      h.text.style(styles.itemContent).children(text),
    );
}

function header(h: Pdf.H<never>) {
  return h.view
    .style(styles.header)
    .children(
      h.view
        .style(styles.detailColumn)
        .children(
          h.text.style(styles.name).children('Rowan Ashby'),
          h.text.style(styles.subtitle).children('Starward Master'),
        ),
      h.view
        .style(styles.linkColumn)
        .children(
          h.link
            .props({ src: 'mailto:rowan@example.com' })
            .style(styles.link)
            .children('rowan@example.com'),
        ),
    );
}

function education(h: Pdf.H<never>) {
  return h.view
    .style(styles.education)
    .children(
      title(h, 'Education'),
      h.text.style(styles.school).children('Starward Academy'),
      h.text.style(styles.degree).children('Starward Master'),
      h.text.style(styles.candidate).children('A long, long time ago'),
    );
}

function skillEntry(h: Pdf.H<never>, name: string, entries: ReadonlyArray<string>) {
  return h.view.children(
    h.text.style(styles.skillTitle).children(name),
    ...entries.map((entry) => item(h, entry)),
  );
}

function skillSection(h: Pdf.H<never>) {
  return h.view.children(title(h, 'Skills'), skillEntry(h, 'Combat Abilities', skills));
}

function experienceEntry(
  h: Pdf.H<never>,
  { company, date, details, position }: (typeof experienceData)[number],
) {
  return h.view
    .style(styles.entryContainer)
    .children(
      h.view
        .style(styles.headerContainer)
        .children(
          h.view
            .style(styles.entryLeftColumn)
            .children(h.text.style(styles.entryTitle).children(`${company} | ${position}`)),
          h.view.style(styles.entryRightColumn).children(h.text.style(styles.date).children(date)),
        ),
      ...details.map((detail) => item(h, detail)),
    );
}

function experience(h: Pdf.H<never>, layout: Layout) {
  return h.view
    .style(styles.experience)
    .style(layout === 'narrow' ? styles.experienceNarrow : {})
    .children(title(h, 'Experience'), ...experienceData.map((entry) => experienceEntry(h, entry)));
}

function resumePage(h: Pdf.H<never>, size: Pdf.PageSize, layout: Layout) {
  return h.page
    .props({ size, orientation: layout === 'landscape' ? 'landscape' : 'portrait' })
    .style(styles.page)
    .children(
      header(h),
      h.view
        .style(styles.container)
        .style(layout === 'narrow' ? styles.containerNarrow : {})
        .children(
          h.view
            .style(styles.leftColumn)
            .style(layout === 'narrow' ? styles.leftColumnNarrow : {})
            .style(layout === 'landscape' ? styles.leftColumnLandscape : {})
            .children(
              h.image.props({ src: images.portrait }).style(styles.image),
              education(h),
              skillSection(h),
            ),
          experience(h, layout),
        ),
      h.text
        .style(styles.footer)
        .style(layout === 'landscape' ? styles.footerLandscape : {})
        .children('This IS the candidate you are looking for'),
    );
}

export const Resume = Pdf.template({ name: 'Resume' }).make({
  view: (h) =>
    h.document
      .props({
        ...metadata,
        author: 'Rowan Ashby',
        keywords: 'awesome, resume, space opera',
        subject: 'The resume of Rowan Ashby',
        title: 'Resume',
      })
      .children(
        resumePage(h, 'A4', 'portrait'),
        resumePage(h, 'A4', 'landscape'),
        resumePage(h, [380, 1250], 'narrow'),
      ),
});
