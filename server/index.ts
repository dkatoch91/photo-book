import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import Anthropic from '@anthropic-ai/sdk';
import { createCaptionHandler } from './captionHandler.ts';
import { createClaudeCaptioner } from './claudeCaptioner.ts';
import { createImageDownloader } from './downloadImage.ts';
import { pexelsImageUrl } from '../src/photos/pexels.ts';

const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT ?? 8787);
const MAX_BODY_BYTES = 10_000;
const ENV_PATH = join(import.meta.dirname, '.env');

type JsonResponse = { status: number; headers?: Record<string, string>; body: unknown };

class BodyTooLargeError extends Error {}

function loadAnthropicApiKey(): string {
  try {
    process.loadEnvFile(ENV_PATH);
  } catch {
    // Reported below as a missing key.
  }
  const anthropicApiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!anthropicApiKey) {
    console.error(`ANTHROPIC_API_KEY is not set. Add it to ${ENV_PATH} (see server/.env.example).`);
    process.exit(1);
  }
  return anthropicApiKey;
}

async function readJsonBody(request: IncomingMessage): Promise<unknown> {
  let size = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    const buffer = Buffer.from(chunk);
    size += buffer.length;
    if (size > MAX_BODY_BYTES) {
      throw new BodyTooLargeError();
    }
    chunks.push(buffer);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

function sendJson(response: ServerResponse, { status, headers = {}, body }: JsonResponse): void {
  response.writeHead(status, { ...headers, 'Content-Type': 'application/json' });
  response.end(JSON.stringify(body));
}

function methodNotAllowed(response: ServerResponse, allowed: string): void {
  response.setHeader('Allow', allowed);
  sendJson(response, { status: 405, body: { error: `Use ${allowed}.` } });
}

const handleCaption = createCaptionHandler(
  createClaudeCaptioner(new Anthropic({ apiKey: loadAnthropicApiKey() }), createImageDownloader()),
  (photoId) => ({ id: photoId, imageUrl: pexelsImageUrl(photoId) }),
);

async function handleCaptionRoute(request: IncomingMessage, response: ServerResponse): Promise<void> {
  let body: unknown;
  try {
    body = await readJsonBody(request);
  } catch (error: unknown) {
    const tooLarge = error instanceof BodyTooLargeError;
    sendJson(response, {
      status: tooLarge ? 413 : 400,
      body: { error: tooLarge ? 'Request body is too large.' : 'Request body must be valid JSON.' },
    });
    return;
  }
  sendJson(response, await handleCaption(body));
}

const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url ?? '/', 'http://localhost');

  if (pathname === '/api/caption') {
    if (request.method !== 'POST') {
      methodNotAllowed(response, 'POST');
      return;
    }
    await handleCaptionRoute(request, response);
    return;
  }

  sendJson(response, { status: 404, body: { error: 'Not found.' } });
});

server.listen(PORT, HOST, () => {
  console.log(`Caption server listening on http://${HOST}:${PORT}`);
});
