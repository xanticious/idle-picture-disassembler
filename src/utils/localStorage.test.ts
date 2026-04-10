import { beforeEach, describe, expect, it } from 'vitest';
import { clearStorage, getItem, removeItem, setItem } from './localStorage';

describe('localStorage utils', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('stores and retrieves a primitive value', () => {
    setItem('count', 42);
    expect(getItem<number>('count')).toBe(42);
  });

  it('stores and retrieves an object', () => {
    const data = { x: 1, label: 'test' };
    setItem('data', data);
    expect(getItem<typeof data>('data')).toEqual(data);
  });

  it('returns null for a missing key', () => {
    expect(getItem('missing')).toBeNull();
  });

  it('removes an item', () => {
    setItem('key', 'value');
    removeItem('key');
    expect(getItem('key')).toBeNull();
  });

  it('clears all stored items', () => {
    setItem('a', 1);
    setItem('b', 2);
    clearStorage();
    expect(getItem('a')).toBeNull();
    expect(getItem('b')).toBeNull();
  });

  it('returns null when stored value is not valid JSON', () => {
    // Bypass the util to inject invalid JSON directly
    localStorage.setItem('bad', '{not json}');
    expect(getItem('bad')).toBeNull();
  });
});
