// Ported from react-pdf's apps/examples/src/examples/jpg-orientation, MIT License, Copyright (c) 2017-present Diego Muracciole.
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
