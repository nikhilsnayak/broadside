import { Pdf, PdfAssets } from '@broadside/pdf';

import { fonts } from '../shared/fonts.ts';
import { metadata } from '../shared/metadata.ts';
import { styles } from './styles.ts';

export const FontsLayer = PdfAssets.layerFonts(fonts);

export const FontsExample = Pdf.template({ name: 'FontsExample' }).make({
  view: (h) =>
    h.document
      .props(metadata)
      .children(
        h.page
          .props({ size: 'A4' })
          .style(styles.page)
          .children(
            h.text.style(styles.title).children('Zażółć gęślą jaźń'),
            h.text
              .style(styles.paragraph)
              .children(
                'A font file draws what the standard fonts can’t: Łódź, Kraków and Plzeň, with its own kerning, in AVATAR and To, and its own ligatures, in office and affine. Long paragraphs wrap and hyphenate as they do in the standard fonts.',
              ),
            h.text.style(styles.hindi).children('नमस्ते दुनिया'),
            h.text.style(styles.total).children('Total: ₹1,23,456.00'),
          ),
      ),
});
