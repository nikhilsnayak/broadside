export interface Pair {
  readonly broadside: string;
  readonly original: string;
}

export interface Subject {
  readonly name: string;
  readonly original: 'react-email' | 'react-pdf';
  readonly files: Pair;
}

export interface Document extends Subject {
  readonly document: string;
}

const email = {
  original: 'react-email',
  files: { broadside: 'warm/email-broadside.ts', original: 'warm/email-react-email.tsx' },
} as const;

const pdf = {
  original: 'react-pdf',
  files: { broadside: 'warm/pdf-broadside.ts', original: 'warm/pdf-react-pdf.tsx' },
} as const;

export const warmRender: ReadonlyArray<Document> = [
  { name: 'receipt', document: 'receipt', ...email },
  { name: 'digest', document: 'digest', ...email },
  { name: 'invoice', document: 'invoice', ...pdf },
  { name: 'resume', document: 'resume', ...pdf },
];

export const packages: ReadonlyArray<Subject> = [
  {
    name: 'email',
    original: 'react-email',
    files: { broadside: 'cold/email-broadside.ts', original: 'cold/email-react-email.tsx' },
  },
  {
    name: 'pdf',
    original: 'react-pdf',
    files: { broadside: 'cold/pdf-broadside.ts', original: 'cold/pdf-react-pdf.tsx' },
  },
];

export const baseline = 'cold/effect.ts';

export const files = [
  baseline,
  ...[...warmRender, ...packages].flatMap((subject) => [
    subject.files.broadside,
    subject.files.original,
  ]),
].filter((file, index, all) => all.indexOf(file) === index);
