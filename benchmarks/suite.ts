export interface Subject {
  readonly name: string;
  readonly library: 'react-email' | 'react-pdf';
  readonly files: { readonly broadside: string; readonly original: string };
}

const email = {
  library: 'react-email',
  files: { broadside: 'warm/email-broadside.ts', original: 'warm/email-react-email.tsx' },
} as const;

const pdf = {
  library: 'react-pdf',
  files: { broadside: 'warm/pdf-broadside.ts', original: 'warm/pdf-react-pdf.tsx' },
} as const;

export const documents: ReadonlyArray<Subject> = [
  { name: 'receipt', ...email },
  { name: 'digest', ...email },
  { name: 'invoice', ...pdf },
  { name: 'resume', ...pdf },
];

export const packages: ReadonlyArray<Subject> = [
  {
    name: 'email',
    library: 'react-email',
    files: { broadside: 'cold/email-broadside.ts', original: 'cold/email-react-email.tsx' },
  },
  {
    name: 'pdf',
    library: 'react-pdf',
    files: { broadside: 'cold/pdf-broadside.ts', original: 'cold/pdf-react-pdf.tsx' },
  },
];

export const baseline = 'cold/effect.ts';

export const files = [
  ...new Set([
    baseline,
    ...[...documents, ...packages].flatMap(({ files: { broadside, original } }) => [
      broadside,
      original,
    ]),
  ]),
];
