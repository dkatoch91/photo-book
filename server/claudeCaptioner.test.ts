import { describe, it, expect } from 'vitest';
import Anthropic from '@anthropic-ai/sdk';
import { CaptionError } from './captionHandler.ts';
import { captionFromMessage, toCaptionError } from './claudeCaptioner.ts';

function textBlock(text: string): Anthropic.TextBlock {
  return { type: 'text', text, citations: null };
}

function kindOf(error: unknown): string {
  return error instanceof CaptionError ? error.kind : 'not a CaptionError';
}

describe('captionFromMessage', () => {
  it('returns the trimmed caption text', () => {
    const message = { stop_reason: 'end_turn' as const, content: [textBlock('  Hello there.\n')] };

    expect(captionFromMessage(message)).toBe('Hello there.');
  });

  it.each([
    ['a refusal', 'refusal' as const, [textBlock('')]],
    ['a reply cut off by max_tokens', 'max_tokens' as const, [textBlock('A long')]],
    ['an empty reply', 'end_turn' as const, [textBlock('   ')]],
    ['a reply with no text block', 'end_turn' as const, []],
  ])('throws no_caption for %s', (_, stop_reason, content) => {
    expect(() => captionFromMessage({ stop_reason, content })).toThrow(CaptionError);
    try {
      captionFromMessage({ stop_reason, content });
    } catch (error) {
      expect(kindOf(error)).toBe('no_caption');
    }
  });
});

describe('toCaptionError', () => {
  const headers = new Headers();

  it.each([
    ['a rate limit', new Anthropic.RateLimitError(429, undefined, 'slow down', headers), 'busy'],
    ['an overload', new Anthropic.InternalServerError(529, undefined, 'overloaded', headers), 'busy'],
    ['a bad image', new Anthropic.BadRequestError(400, undefined, 'bad image', headers), 'image_unreadable'],
    ['a bad API key', new Anthropic.AuthenticationError(401, undefined, 'bad key', headers), 'unavailable'],
    ['a network failure', new Anthropic.APIConnectionError({ message: 'offline' }), 'unavailable'],
    ['an unknown error', new Error('boom'), 'unavailable'],
  ])('maps %s to %s', (_, error, kind) => {
    expect(toCaptionError(error).kind).toBe(kind);
  });

  it('keeps an existing CaptionError', () => {
    expect(toCaptionError(new CaptionError('no_caption')).kind).toBe('no_caption');
  });

  it('never carries the raw message', () => {
    const raw = new Anthropic.AuthenticationError(401, undefined, 'invalid key sk-ant-123', headers);

    expect(toCaptionError(raw).message).not.toContain('sk-ant');
  });
});
