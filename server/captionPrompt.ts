import type { Tone } from '../src/captions/tones.ts';

export const CAPTION_PROMPT_TEMPLATE = `You write short captions for family photo books and greeting cards. Look at
the photo and write one caption of 8 to 16 words, in the voice of the person
who took it, as if writing in the margin of a keepsake.

Rules:
- Describe only what you can see: expressions, clothing, setting, light,
  color, gestures. Do not guess names, ages, relationships (mom, grandpa),
  the occasion, or what anyone is thinking.
- Choose ONE concrete detail (a laugh, the light, a gesture) and build the
  caption around it. Do not list everything in the photo.
- Sound like a person, not a catalogue. Vary the shape: sometimes a fragment,
  sometimes a short sentence.
- Never use: capturing, moment, memories, joy, heartwarming, testament,
  snapshot, a group of, gathered together, cherished.
- Output the caption only. No quotes, hashtags, emoji or explanation.

Tone: {tone}

Style examples (do not reuse their wording):
- Sunday light on the porch, and the kettle still warm.
- Matching scarves, mismatched smiles.
- Someone just said something funny; no one is looking at the camera.`;

export function buildCaptionPrompt(tone: Tone): string {
  return CAPTION_PROMPT_TEMPLATE.replace('{tone}', tone);
}

// The previous prompt (caption-lab's winning C_examples, adapted for images), kept for comparisons.
export const LEGACY_CAPTION_PROMPT = `You write captions for family photo books.
Write ONE caption, at most 12 words, in a warm tone, with no emoji.
Describe only what is visible in the photo. Do not invent names, ages, places or events.
Output only the caption text, nothing else.

Examples of the style:
Photo shows: Two children splashing in a paddling pool
Caption: Summer is better with someone to splash.

Photo shows: An older man reading a bedtime story to a small girl
Caption: Story time, the favorite part of the day.

Now write the caption for the attached photo.
Caption:`;
