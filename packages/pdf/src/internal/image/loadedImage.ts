// Ported from react-pdf's image package (packages/image/src/resolve) and layout
// (packages/layout/src/image/getSource, image/fetchImage), MIT License,
// Copyright (c) 2017-present Diego Muracciole.

import type { WriteImage } from '../file/documentModel.ts';
import type { Orientation } from './exif.ts';

export interface LoadedImage {
  readonly width: number;
  readonly height: number;
  readonly orientation: Orientation;
  readonly write: WriteImage;
}
