import { readFileSync } from 'node:fs';

const dataUrl = (name: string, type: string) =>
  `data:font/${type};base64,${readFileSync(new URL(`./fonts/${name}`, import.meta.url)).toString('base64')}`;

export const fonts = {
  'Noto Sans': {
    normal: {
      400: dataUrl('NotoSans-Regular.ttf', 'ttf'),
      700: dataUrl('NotoSans-Bold.woff', 'woff'),
    },
  },
  Montserrat: { normal: { 700: dataUrl('Montserrat-Bold.otf', 'otf') } },
  'Noto Sans Devanagari': { normal: { 400: dataUrl('NotoSansDevanagari-Regular.ttf', 'ttf') } },
};
