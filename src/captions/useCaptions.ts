import { useCallback, useRef, useState } from 'react';
import { fetchCaption } from '../api/fetchCaption';
import { DEFAULT_TONE } from './tones';
import type { Tone } from './tones';

export type CaptionEntry =
  | { status: 'loading'; tone: Tone }
  | { status: 'done'; tone: Tone; text: string }
  | { status: 'error'; tone: Tone; message: string; unavailable: boolean };

export type CaptionsState = {
  entries: Record<string, CaptionEntry>;
  ensureCaptions: (photoIds: readonly string[]) => void;
  loadCaption: (photoId: string, tone: Tone, refresh: boolean) => void;
};

export function useCaptions(): CaptionsState {
  const [entries, setEntries] = useState<Record<string, CaptionEntry>>({});
  const requestedRef = useRef(new Set<string>());
  const latestRequestRef = useRef(new Map<string, number>());

  const startRequest = useCallback((photoId: string, tone: Tone, refresh: boolean) => {
    const requestNumber = (latestRequestRef.current.get(photoId) ?? 0) + 1;
    latestRequestRef.current.set(photoId, requestNumber);
    requestedRef.current.add(photoId);

    fetchCaption(photoId, { tone, refresh }).then((result) => {
      if (latestRequestRef.current.get(photoId) !== requestNumber) {
        return;
      }
      const entry: CaptionEntry = result.ok
        ? { status: 'done', tone, text: result.caption }
        : { status: 'error', tone, message: result.error, unavailable: result.unavailable };
      setEntries((current) => ({ ...current, [photoId]: entry }));
    });
  }, []);

  const ensureCaptions = useCallback(
    (photoIds: readonly string[]) => {
      photoIds
        .filter((photoId) => !requestedRef.current.has(photoId))
        .forEach((photoId) => startRequest(photoId, DEFAULT_TONE, false));
    },
    [startRequest],
  );

  const loadCaption = useCallback(
    (photoId: string, tone: Tone, refresh: boolean) => {
      setEntries((current) => ({ ...current, [photoId]: { status: 'loading', tone } }));
      startRequest(photoId, tone, refresh);
    },
    [startRequest],
  );

  return { entries, ensureCaptions, loadCaption };
}
