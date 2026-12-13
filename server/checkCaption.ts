export const MIN_WORDS = 8;
export const MAX_WORDS = 16;

// The "Never use" list from the caption prompt.
export const BANNED_PHRASES = [
  'capturing',
  'moment',
  'memories',
  'joy',
  'heartwarming',
  'testament',
  'snapshot',
  'a group of',
  'gathered together',
  'cherished',
] as const;

export type CaptionCheckResult = {
  passed: boolean;
  wordCount: number;
  wordCountOk: boolean;
  bannedPhrases: string[];
  noEmoji: boolean;
  singleLine: boolean;
};

const EMOJI = /\p{Extended_Pictographic}/u;
const HAS_LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;

function phrasePattern(phrase: string): RegExp {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+');
  return new RegExp(`\\b${escaped}s?\\b`, 'i');
}

const BANNED_PATTERNS = BANNED_PHRASES.map((phrase) => ({ phrase, pattern: phrasePattern(phrase) }));

export function countWords(text: string): number {
  return text.split(/\s+/).filter((token) => HAS_LETTER_OR_DIGIT.test(token)).length;
}

export function checkCaption(caption: string): CaptionCheckResult {
  const text = caption.trim();
  const wordCount = countWords(text);
  const wordCountOk = wordCount >= MIN_WORDS && wordCount <= MAX_WORDS;
  const bannedPhrases = BANNED_PATTERNS.filter(({ pattern }) => pattern.test(text)).map(({ phrase }) => phrase);
  const noEmoji = !EMOJI.test(text);
  const singleLine = !/[\r\n]/.test(text);

  return {
    passed: wordCountOk && bannedPhrases.length === 0 && noEmoji && singleLine,
    wordCount,
    wordCountOk,
    bannedPhrases,
    noEmoji,
    singleLine,
  };
}
