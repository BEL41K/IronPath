import { describe, expect, it } from '@jest/globals';
import { LruCache } from './lru-cache';

describe('LruCache', () => {
  it('evicts the least recently used entry when full', () => {
    const cache = new LruCache<string, number>(2, 60_000);
    cache.set('a', 1);
    cache.set('b', 2);
    expect(cache.get('a')).toBe(1); // "a" becomes the most recently used
    cache.set('c', 3);
    expect(cache.get('b')).toBeUndefined();
    expect(cache.get('a')).toBe(1);
    expect(cache.get('c')).toBe(3);
    expect(cache.size).toBe(2);
  });

  it('expires entries after the TTL', () => {
    let now = 0;
    const cache = new LruCache<string, number>(10, 5 * 60_000, () => now);
    cache.set('a', 1);
    now = 5 * 60_000 - 1;
    expect(cache.get('a')).toBe(1);
    now = 5 * 60_000;
    expect(cache.get('a')).toBeUndefined();
    expect(cache.size).toBe(0);
  });

  it('overwrites a value and refreshes its TTL', () => {
    let now = 0;
    const cache = new LruCache<string, number>(10, 1_000, () => now);
    cache.set('a', 1);
    now = 900;
    cache.set('a', 2);
    now = 1_500;
    expect(cache.get('a')).toBe(2);
  });

  it('rejects a non-positive capacity', () => {
    expect(() => new LruCache(0, 1_000)).toThrow();
  });
});
