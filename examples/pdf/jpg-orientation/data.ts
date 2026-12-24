// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/jpg-orientation

import { images } from '../shared/images.ts';

const descriptions = [
  'Normal',
  'Flipped horizontal',
  'Rotated 180°',
  'Flipped vertical',
  'Transposed',
  'Rotated 90° CW',
  'Transversed',
  'Rotated 90° CCW',
];

export const orientations = images.orientations.map((src, index) => ({
  src,
  label: `Orientation ${index + 1}`,
  desc: descriptions[index],
}));
