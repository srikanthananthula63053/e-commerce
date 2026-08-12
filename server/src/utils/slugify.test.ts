import { describe, it, expect, vi } from 'vitest';
import { slugify, generateUniqueSlug } from './slugify';

describe('slugify', () => {
  it('lowercases and hyphenates', () => {
    expect(slugify('Aurora 14 Ultrabook')).toBe('aurora-14-ultrabook');
  });

  it('strips non-alphanumeric characters', () => {
    expect(slugify("Men's Merino Wool Sweater!")).toBe('men-s-merino-wool-sweater');
  });

  it('trims leading/trailing hyphens', () => {
    expect(slugify('  --Hello World--  ')).toBe('hello-world');
  });

  it('collapses repeated separators into one hyphen', () => {
    expect(slugify('A   B---C')).toBe('a-b-c');
  });
});

describe('generateUniqueSlug', () => {
  it('returns the base slug when nothing collides', async () => {
    const exists = vi.fn().mockResolvedValue(false);
    await expect(generateUniqueSlug('New Product', exists)).resolves.toBe('new-product');
    expect(exists).toHaveBeenCalledWith('new-product');
  });

  it('appends -2, -3, ... until a free slug is found', async () => {
    const taken = new Set(['taken', 'taken-2', 'taken-3']);
    const exists = vi.fn().mockImplementation(async (slug: string) => taken.has(slug));
    await expect(generateUniqueSlug('Taken', exists)).resolves.toBe('taken-4');
    expect(exists).toHaveBeenCalledTimes(4);
  });
});
