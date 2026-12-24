import type { WriteImage } from '../file/documentModel.ts';
import type { Orientation } from './exif.ts';

export interface LoadedImage {
  readonly width: number;
  readonly height: number;
  readonly orientation: Orientation;
  readonly write: WriteImage;
}
