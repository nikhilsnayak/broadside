import { readFileSync } from 'node:fs';

function dataUrl(name: string, type: string) {
  return `data:${type};base64,${readFileSync(new URL(`./images/${name}`, import.meta.url)).toString('base64')}`;
}

export const images = {
  landscape: dataUrl('landscape.jpg', 'image/jpeg'),
  dusk: dataUrl('dusk.jpg', 'image/jpeg'),
  portrait: dataUrl('portrait.jpg', 'image/jpeg'),
  logo: dataUrl('logo.png', 'image/png'),
  orientations: Array.from({ length: 8 }, (_, index) =>
    dataUrl(`orientation${index + 1}.jpg`, 'image/jpeg'),
  ),
};
