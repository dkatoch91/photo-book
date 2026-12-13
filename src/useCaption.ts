import { useEffect, useState } from 'react';
import { fetchCaption } from './api/fetchCaption';
import type { CaptionResult } from './api/fetchCaption';
import { DEFAULT_TONE } from './captions/tones';
import type { Tone } from './captions/tones';

type CaptionRequest = { tone: Tone; refresh: boolean };
type LoadedCaption = { photoId: string; request: CaptionRequest; result: CaptionResult };

export type CaptionState = {
  caption: CaptionResult | null;
  tone: Tone;
  setTone: (tone: Tone) => void;
  requestNewCaption: () => void;
};

export function useCaption(photoId: string | undefined): CaptionState {
  const [request, setRequest] = useState<CaptionRequest>({ tone: DEFAULT_TONE, refresh: false });
  const [loaded, setLoaded] = useState<LoadedCaption | null>(null);

  useEffect(() => {
    if (!photoId) {
      return;
    }
    const controller = new AbortController();
    fetchCaption(photoId, { signal: controller.signal, ...request }).then((result) => {
      if (!controller.signal.aborted) {
        setLoaded({ photoId, request, result });
      }
    });
    return () => controller.abort();
  }, [photoId, request]);

  const isCurrent = loaded !== null && loaded.photoId === photoId && loaded.request === request;

  return {
    caption: isCurrent ? loaded.result : null,
    tone: request.tone,
    setTone: (tone) => setRequest({ tone, refresh: false }),
    requestNewCaption: () => setRequest((current) => ({ tone: current.tone, refresh: true })),
  };
}
