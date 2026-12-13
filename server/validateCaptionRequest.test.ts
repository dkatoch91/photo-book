import { describe, it, expect } from 'vitest';
import { validateCaptionRequest } from './validateCaptionRequest.ts';

describe('validateCaptionRequest', () => {
  it('accepts a photo id', () => {
    expect(validateCaptionRequest({ photoId: '7322361' })).toEqual({
      ok: true,
      photoId: '7322361',
      tone: 'warm',
      refresh: false,
    });
  });

  it('trims the photo id', () => {
    expect(validateCaptionRequest({ photoId: ' 7322361 ' })).toMatchObject({ photoId: '7322361' });
  });

  it.each([
    ['a missing body', undefined],
    ['a non-object body', '7322361'],
    ['a missing photoId', {}],
    ['an empty photoId', { photoId: '  ' }],
    ['a non-string photoId', { photoId: 123 }],
    ['an image URL instead of a photoId', { imageUrl: 'https://images.pexels.com/photos/1/a.jpeg' }],
  ])('rejects %s', (_, body) => {
    expect(validateCaptionRequest(body)).toEqual({ ok: false, error: 'photoId is required.' });
  });

  it.each([
    ['a Pixabay-style id', 'pixabay-123'],
    ['letters', 'abc'],
    ['a path', '123/../456'],
    ['zero', '0'],
    ['an overly long number', '1'.repeat(13)],
  ])('rejects %s as a photo id', (_, photoId) => {
    expect(validateCaptionRequest({ photoId })).toEqual({
      ok: false,
      error: 'photoId must be a Pexels photo ID.',
    });
  });

  it('accepts refresh: true', () => {
    expect(validateCaptionRequest({ photoId: '7322361', refresh: true })).toEqual({
      ok: true,
      photoId: '7322361',
      tone: 'warm',
      refresh: true,
    });
  });

  it.each(['warm', 'playful', 'poetic'])('accepts tone %s', (tone) => {
    expect(validateCaptionRequest({ photoId: '7322361', tone })).toMatchObject({ ok: true, tone });
  });

  it('defaults the tone to warm', () => {
    expect(validateCaptionRequest({ photoId: '7322361', tone: undefined })).toMatchObject({ tone: 'warm' });
  });

  it.each([['an unknown tone', 'sad'], ['the wrong case', 'Warm'], ['an empty string', ''], ['a number', 3], ['null', null]])(
    'rejects %s',
    (_, tone) => {
      expect(validateCaptionRequest({ photoId: '7322361', tone })).toEqual({
        ok: false,
        error: 'tone must be one of: warm, playful, poetic.',
      });
    },
  );

  it.each([['a string', 'yes'], ['a number', 1], ['null', null]])(
    'rejects refresh given as %s',
    (_, refresh) => {
      expect(validateCaptionRequest({ photoId: '7322361', refresh })).toEqual({
        ok: false,
        error: 'refresh must be true or false.',
      });
    },
  );
});
