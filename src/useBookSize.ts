import { useEffect, useState } from 'react';
import { fitBook } from './layout/fitBook';
import type { Size } from './layout/fitBook';

const SHARE_OF_AVAILABLE_SPACE = 0.9;

export function useBookSize(
  aspectRatio: number,
  useViewportHeight: boolean,
): { stageRef: (element: HTMLElement | null) => void; size: Size | null } {
  const [stage, setStage] = useState<HTMLElement | null>(null);
  const [available, setAvailable] = useState<Size | null>(null);

  useEffect(() => {
    if (!stage) {
      return;
    }
    const measure = () =>
      setAvailable({
        width: stage.clientWidth,
        height: useViewportHeight ? window.innerHeight : stage.clientHeight,
      });
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [stage, useViewportHeight]);

  return { stageRef: setStage, size: available ? fitBook(available, aspectRatio, SHARE_OF_AVAILABLE_SPACE) : null };
}
