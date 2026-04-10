import { describe, expect, it } from 'vitest';
import { getPicsumUrl, getRandomPicsumUrl } from './picsum';

describe('getPicsumUrl', () => {
  it('generates a URL with width and height', () => {
    expect(getPicsumUrl({ width: 200, height: 300 })).toBe(
      'https://picsum.photos/200/300',
    );
  });

  it('generates a URL with width only', () => {
    expect(getPicsumUrl({ width: 400 })).toBe('https://picsum.photos/400');
  });

  it('generates a seeded URL', () => {
    expect(getPicsumUrl({ width: 200, height: 300, seed: 'forest' })).toBe(
      'https://picsum.photos/seed/forest/200/300',
    );
  });

  it('generates a seeded URL with a numeric seed', () => {
    expect(getPicsumUrl({ width: 200, height: 300, seed: 42 })).toBe(
      'https://picsum.photos/seed/42/200/300',
    );
  });

  it('appends grayscale query param', () => {
    const url = getPicsumUrl({ width: 200, height: 300, grayscale: true });
    expect(url).toContain('grayscale');
  });

  it('appends blur query param within valid range', () => {
    const url = getPicsumUrl({ width: 200, height: 300, blur: 5 });
    expect(url).toContain('blur=5');
  });

  it('ignores blur values outside 1–10', () => {
    const url = getPicsumUrl({ width: 200, height: 300, blur: 0 });
    expect(url).not.toContain('blur');

    const url2 = getPicsumUrl({ width: 200, height: 300, blur: 11 });
    expect(url2).not.toContain('blur');
  });

  it('does not append grayscale when false', () => {
    const url = getPicsumUrl({ width: 200, grayscale: false });
    expect(url).not.toContain('grayscale');
  });
});

describe('getRandomPicsumUrl', () => {
  it('returns a URL with the correct dimensions', () => {
    expect(getRandomPicsumUrl(800, 600)).toBe('https://picsum.photos/800/600');
  });

  it('returns a URL with width only when height is omitted', () => {
    expect(getRandomPicsumUrl(512)).toBe('https://picsum.photos/512');
  });
});
