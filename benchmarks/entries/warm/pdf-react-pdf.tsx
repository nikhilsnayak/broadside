import { Invoice } from '@broadside/examples-pdf/invoice/react-pdf.tsx';
import { Resume } from '@broadside/examples-pdf/resume/react-pdf.tsx';
import { renderToBuffer } from '@react-pdf/renderer';

export const documents = {
  invoice: () => renderToBuffer(Invoice()),
  resume: () => renderToBuffer(Resume()),
};
