// Ported from, with licenses in THIRD_PARTY_NOTICES.md:
// - react-email: packages/react-email/src/components/markdown/styles.ts,
//   packages/react-email/src/components/markdown/utils/parse-css-in-js-to-inline-css.ts

import { memoize } from 'effect/Function';

import type * as Email from '../Email.ts';
import type { MarkdownStyles } from '../kit/Markdown.ts';

const heading: Email.Style = { fontWeight: '500', paddingTop: 20 };

const codeInline: Email.Style = {
  color: '#212529',
  fontSize: '87.5%',
  display: 'inline',
  background: ' #f8f8f8',
  fontFamily: 'SFMono-Regular,Menlo,Monaco,Consolas,monospace',
};

export const defaultStyles = {
  h1: { ...heading, fontSize: '2.5rem' },
  h2: { ...heading, fontSize: '2rem' },
  h3: { ...heading, fontSize: '1.75rem' },
  h4: { ...heading, fontSize: '1.5rem' },
  h5: { ...heading, fontSize: '1.25rem' },
  h6: { ...heading, fontSize: '1rem' },
  blockQuote: {
    background: '#f9f9f9',
    borderLeft: '10px solid #ccc',
    margin: '1.5em 10px',
    padding: '1em 10px',
  },
  bold: { fontWeight: 'bold' },
  italic: { fontStyle: 'italic' },
  link: { color: '#007bff', textDecoration: 'underline', backgroundColor: 'transparent' },
  codeBlock: {
    ...codeInline,
    display: 'block',
    paddingTop: 10,
    paddingRight: 10,
    paddingLeft: 10,
    paddingBottom: 1,
    marginBottom: 20,
    wordWrap: 'break-word',
  },
  codeInline: { ...codeInline, wordWrap: 'break-word' },
} satisfies MarkdownStyles;

const pixelProperties: ReadonlySet<string> = new Set([
  'width',
  'height',
  'margin',
  'marginTop',
  'marginRight',
  'marginBottom',
  'marginLeft',
  'padding',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'borderWidth',
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'outlineWidth',
  'top',
  'right',
  'bottom',
  'left',
  'fontSize',
  'letterSpacing',
  'wordSpacing',
  'maxWidth',
  'minWidth',
  'maxHeight',
  'minHeight',
  'borderRadius',
  'borderTopLeftRadius',
  'borderTopRightRadius',
  'borderBottomLeftRadius',
  'borderBottomRightRadius',
  'textIndent',
  'gridColumnGap',
  'gridRowGap',
  'gridGap',
  'translateX',
  'translateY',
]);

function kebabCase(property: string): string {
  return property.replaceAll(/([a-z0-9])([A-Z])/gu, '$1-$2').toLowerCase();
}

function cssValue(property: string, value: string | number): string {
  return typeof value === 'number' && pixelProperties.has(property) ? `${value}px` : String(value);
}

const joinStyle = memoize((style: Email.Style): string =>
  Object.entries(style)
    .flatMap(([property, value]) =>
      value === undefined || value === null || value === false || value === ''
        ? []
        : [`${kebabCase(property)}:${cssValue(property, value)}`],
    )
    .join(';'),
);

export function styleText(style: Email.Style | undefined): string | undefined {
  return style === undefined ? undefined : joinStyle(style) || undefined;
}
