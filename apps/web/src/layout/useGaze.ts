import { useEffect, type RefObject } from 'react';

export const prefersStill = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Turns eyes (pupils, highlights) towards the pointer, by at most `reach` units of their drawing. */
export function useGaze(
  face: RefObject<Element | null>,
  parts: RefObject<SVGElement | null>[],
  reach: number,
): void {
  useEffect(() => {
    if (prefersStill()) return;
    let frame = 0;
    const look = (event: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = face.current?.getBoundingClientRect();
        if (!box?.width) return;
        const angle = Math.atan2(
          event.clientY - (box.top + box.height * 0.32),
          event.clientX - (box.left + box.width * 0.5),
        );
        for (const part of parts) {
          if (part.current) {
            part.current.style.transform = `translate(${Math.cos(angle) * reach}px, ${Math.sin(angle) * reach}px)`;
          }
        }
      });
    };
    addEventListener('pointermove', look, { passive: true });
    return () => {
      removeEventListener('pointermove', look);
      cancelAnimationFrame(frame);
    };
    // the refs are stable for the life of the component
  }, []);
}
