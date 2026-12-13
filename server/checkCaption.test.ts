import { describe, it, expect } from 'vitest';
import { checkCaption, countWords } from './checkCaption.ts';

const good = 'Matching scarves and mismatched smiles under a pale winter sky.';

describe('countWords', () => {
  it.each([
    ['simple words', 'one two three', 3],
    ['extra spaces and a trailing newline', '  one   two\tthree\n', 3],
    ['punctuation attached to words', 'Sunday light, on the porch.', 5],
    ['a hyphenated word as one word', 'mismatched sun-bleached smiles', 3],
    ['a standalone dash as no word', 'light — and the kettle', 4],
    ['an empty string', '', 0],
  ])('counts %s', (_, text, expected) => {
    expect(countWords(text)).toBe(expected);
  });
});

describe('checkCaption', () => {
  it('passes a good caption', () => {
    expect(checkCaption(good)).toEqual({
      passed: true,
      wordCount: 10,
      wordCountOk: true,
      bannedPhrases: [],
      noEmoji: true,
      singleLine: true,
    });
  });

  describe('word count, 8 to 16', () => {
    it.each([
      [7, false],
      [8, true],
      [16, true],
      [17, false],
    ])('%i words passes: %s', (count, expected) => {
      const caption = Array.from({ length: count }, () => 'word').join(' ');

      expect(checkCaption(caption)).toMatchObject({ wordCount: count, wordCountOk: expected, passed: expected });
    });
  });

  describe('banned phrases', () => {
    it.each([
      ['capturing', 'Capturing the light on the porch and the kettle still warm.'],
      ['moment', 'A quiet moment on the porch with the kettle still warm.'],
      ['moment', 'Small moments on the porch with the kettle still warm today.'],
      ['memories', 'Porch light and kettle steam, the stuff of memories for sure.'],
      ['joy', 'Pure joy on the porch with the kettle still warm today.'],
      ['heartwarming', 'A heartwarming scene on the porch, the kettle still warm.'],
      ['testament', 'A testament to Sunday light on the porch and warm tea.'],
      ['snapshot', 'A snapshot of Sunday light on the porch and warm tea.'],
      ['a group of', 'A group of friends laughing on the porch in Sunday light.'],
      ['gathered together', 'Everyone gathered together on the porch in soft Sunday light.'],
      ['cherished', 'Cherished Sunday light on the porch, the kettle still warm.'],
    ])('flags %s', (phrase, caption) => {
      const result = checkCaption(caption);

      expect(result.bannedPhrases).toEqual([phrase]);
      expect(result.passed).toBe(false);
    });

    it('lists every banned phrase found', () => {
      expect(checkCaption('A joyful? No: pure joy, a moment of cherished light today.').bannedPhrases).toEqual([
        'moment',
        'joy',
        'cherished',
      ]);
    });

    it('does not flag words that merely contain a banned word', () => {
      const caption = 'Momentum on the slide, a joyride of laughter in enjoyable sunshine.';

      expect(checkCaption(caption).bannedPhrases).toEqual([]);
    });
  });

  describe('emoji', () => {
    it.each([
      ['a face', 'Matching scarves and mismatched smiles under a pale sky 😊'],
      ['a heart', 'Matching scarves and mismatched smiles under a pale sky ❤️'],
      ['a symbol emoji', 'Matching scarves and mismatched smiles under a pale sky ✨'],
    ])('fails with %s', (_, caption) => {
      expect(checkCaption(caption)).toMatchObject({ noEmoji: false, passed: false });
    });

    it('allows ordinary punctuation like dashes and quotes', () => {
      expect(checkCaption('Matching scarves — “mismatched” smiles — under a pale winter sky.').noEmoji).toBe(true);
    });
  });

  describe('single line', () => {
    it.each([
      ['a newline', 'Matching scarves and mismatched smiles.\nUnder a pale winter sky today.'],
      ['a carriage return', 'Matching scarves and mismatched smiles.\r\nUnder a pale winter sky today.'],
    ])('fails with %s inside', (_, caption) => {
      expect(checkCaption(caption)).toMatchObject({ singleLine: false, passed: false });
    });

    it('ignores a trailing newline', () => {
      expect(checkCaption(`${good}\n`).singleLine).toBe(true);
    });
  });
});
