const PICSUM_BASE = 'https://picsum.photos';

export interface PicsumOptions {
  width: number;
  height?: number;
  /** Fix the image to a specific seed string or number. */
  seed?: string | number;
  grayscale?: boolean;
  /** Blur level 1–10. Values outside this range are ignored. */
  blur?: number;
}

/**
 * Build a Lorem Picsum URL.
 *
 * Basic usage:
 *   getPicsumUrl({ width: 200, height: 300 })
 *   // → https://picsum.photos/200/300
 *
 * Seeded (reproducible) image:
 *   getPicsumUrl({ width: 200, height: 300, seed: 'forest' })
 *   // → https://picsum.photos/seed/forest/200/300
 */
export function getPicsumUrl({
  width,
  height,
  seed,
  grayscale = false,
  blur,
}: PicsumOptions): string {
  const segments: string[] = [PICSUM_BASE];

  if (seed !== undefined) {
    segments.push('seed', String(seed));
  }

  segments.push(String(width));

  if (height !== undefined) {
    segments.push(String(height));
  }

  const url = new URL(segments.join('/'));

  if (grayscale) {
    url.searchParams.set('grayscale', '');
  }

  if (blur !== undefined && blur >= 1 && blur <= 10) {
    url.searchParams.set('blur', String(blur));
  }

  return url.toString();
}

/**
 * Return a random (unseeded) Lorem Picsum image URL.
 *
 * @example
 *   getRandomPicsumUrl(800, 600)
 *   // → https://picsum.photos/800/600
 */
export function getRandomPicsumUrl(width: number, height?: number): string {
  return getPicsumUrl({ width, height });
}
