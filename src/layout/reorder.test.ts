import { describe, it, expect } from 'vitest';
import { neighbourIndex, reorder } from './reorder';

const photos = ['a', 'b', 'c', 'd'];

describe('reorder', () => {
  it('swaps the photos at the two indexes', () => {
    expect(reorder(photos, 0, 2)).toEqual(['c', 'b', 'a', 'd']);
  });

  it('swaps the same way in either direction', () => {
    expect(reorder(photos, 3, 1)).toEqual(reorder(photos, 1, 3));
  });

  it('swaps neighbours', () => {
    expect(reorder(photos, 1, 2)).toEqual(['a', 'c', 'b', 'd']);
  });

  it('swaps the first and last photo', () => {
    expect(reorder(photos, 0, 3)).toEqual(['d', 'b', 'c', 'a']);
  });

  it('does not change the original array', () => {
    const original = [...photos];

    reorder(photos, 0, 2);

    expect(photos).toEqual(original);
  });

  it('returns a new array', () => {
    expect(reorder(photos, 0, 2)).not.toBe(photos);
  });

  it('leaves the order unchanged for the same index', () => {
    expect(reorder(photos, 2, 2)).toEqual(photos);
  });

  it.each([
    ['a negative from index', -1, 2],
    ['a negative to index', 1, -1],
    ['a from index past the end', 4, 0],
    ['a to index past the end', 0, 4],
    ['a fractional index', 0.5, 2],
    ['NaN', Number.NaN, 2],
  ])('leaves the order unchanged for %s', (_, fromIndex, toIndex) => {
    expect(reorder(photos, fromIndex, toIndex)).toEqual(photos);
  });

  it('handles an empty list', () => {
    expect(reorder([], 0, 0)).toEqual([]);
  });

  it('keeps the same objects, not copies', () => {
    const first = { id: '1' };
    const second = { id: '2' };

    const [a, b] = reorder([first, second], 0, 1);

    expect(a).toBe(second);
    expect(b).toBe(first);
  });
});

describe('neighbourIndex', () => {
  it('steps one place earlier', () => {
    expect(neighbourIndex(2, -1, 4)).toBe(1);
  });

  it('steps one place later', () => {
    expect(neighbourIndex(2, 1, 4)).toBe(3);
  });

  it('has nothing before the first place', () => {
    expect(neighbourIndex(0, -1, 4)).toBeNull();
  });

  it('has nothing after the last place', () => {
    expect(neighbourIndex(3, 1, 4)).toBeNull();
  });

  it('has no neighbours when there is only one place', () => {
    expect(neighbourIndex(0, -1, 1)).toBeNull();
    expect(neighbourIndex(0, 1, 1)).toBeNull();
  });

  it.each([
    ['a negative index', -1],
    ['an index past the end', 4],
    ['a fractional index', 1.5],
  ])('has no neighbour for %s', (_, index) => {
    expect(neighbourIndex(index, 1, 4)).toBeNull();
  });
});
