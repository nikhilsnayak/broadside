import { QuickStart } from '@broadside/examples-pdf/quick-start/react-pdf.tsx';
import { pdf } from '@react-pdf/renderer';

export const main = () => pdf(QuickStart()).toBlob();
