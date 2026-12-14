import { useCallback, useLayoutEffect, useRef } from 'react';

/** Keeps the same spot of a scrolled picture in the middle while its size changes; at first its centre. */
export function useKeptMiddle(size: number) {
  const view = useRef<HTMLDivElement>(null);
  const middle = useRef({ x: 0.5, y: 0.5 });

  const keepMiddle = useCallback(() => {
    const el = view.current;
    if (!el?.scrollWidth || !el.scrollHeight) return;
    middle.current = {
      x: (el.scrollLeft + el.clientWidth / 2) / el.scrollWidth,
      y: (el.scrollTop + el.clientHeight / 2) / el.scrollHeight,
    };
  }, []);
  const restoreMiddle = useCallback(() => {
    const el = view.current;
    if (!el) return;
    el.scrollLeft = middle.current.x * el.scrollWidth - el.clientWidth / 2;
    el.scrollTop = middle.current.y * el.scrollHeight - el.clientHeight / 2;
  }, []);
  useLayoutEffect(restoreMiddle, [size, restoreMiddle]);

  return { view, keepMiddle, restoreMiddle };
}
