import Anthropic from '@anthropic-ai/sdk';
import { CaptionError } from './captionHandler.ts';
import type { GenerateCaption } from './captionHandler.ts';
import type { DownloadedImage, DownloadImage } from './downloadImage.ts';
import { buildCaptionPrompt } from './captionPrompt.ts';

// Model and max_tokens follow caption-lab/compare.mjs; the prompt lives in captionPrompt.ts.
const MODEL = 'claude-haiku-5-5';
const MAX_TOKENS = 1000;

type CaptionMessage = Pick<Anthropic.Message, 'content' | 'stop_reason'>;

export function captionFromMessage(message: CaptionMessage): string {
  if (message.stop_reason !== 'end_turn') {
    throw new CaptionError('no_caption');
  }
  const text = message.content.find((block) => block.type === 'text')?.text.trim() ?? '';
  if (text === '') {
    throw new CaptionError('no_caption');
  }
  return text;
}

function logApiError(error: Anthropic.APIError): void {
  console.error(`Claude API error: ${error.name} (status ${error.status ?? 'none'})`);
}

export function toCaptionError(error: unknown): CaptionError {
  if (error instanceof CaptionError) {
    return error;
  }
  if (error instanceof Anthropic.APIError) {
    logApiError(error);
  }
  if (error instanceof Anthropic.RateLimitError) {
    return new CaptionError('busy');
  }
  if (error instanceof Anthropic.InternalServerError && error.status === 529) {
    return new CaptionError('busy');
  }
  if (error instanceof Anthropic.BadRequestError) {
    return new CaptionError('image_unreadable');
  }
  return new CaptionError('unavailable');
}

export async function captionImage(
  client: Anthropic,
  image: DownloadedImage,
  prompt: string,
): Promise<string> {
  try {
    const message = await client.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: image.mediaType, data: image.data } },
            { type: 'text', text: prompt },
          ],
        },
      ],
    });
    return captionFromMessage(message);
  } catch (error: unknown) {
    throw toCaptionError(error);
  }
}

export function createClaudeCaptioner(client: Anthropic, downloadImage: DownloadImage): GenerateCaption {
  return async (photo, tone) => {
    const image = await downloadImage(photo.imageUrl);
    return captionImage(client, image, buildCaptionPrompt(tone));
  };
}
