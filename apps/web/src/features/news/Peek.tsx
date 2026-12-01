import { useCallback, useEffect, useRef, useState } from 'react';

/** The picture of the hovered headline, trailing behind the pointer. */
export function usePeek() {
  const [url, setUrl] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const image = useRef<HTMLImageElement>(null);
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const move = (event: PointerEvent) => {
      pointer.current = { x: event.clientX, y: event.clientY };
    };
    const away = () => setOpen(false);
    addEventListener('pointermove', move, { passive: true });
    addEventListener('scroll', away, { passive: true });
    return () => {
      removeEventListener('pointermove', move);
      removeEventListener('scroll', away);
    };
  }, []);

  // the loop runs only while a picture is on screen
  useEffect(() => {
    if (!open) return;
    const ease = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0.16;
    const at = { ...pointer.current };
    let frame = requestAnimationFrame(function follow() {
      at.x += (pointer.current.x - at.x) * ease;
      at.y += (pointer.current.y - at.y) * ease;
      const tilt = Math.max(-7, Math.min(7, (pointer.current.x - at.x) * 0.05));
      if (image.current) {
        const { offsetWidth: width, offsetHeight: height } = image.current;
        const left = Math.min(at.x + 28, innerWidth - width - 20);
        // under the pointer, so the headline being read stays clear; above it near the bottom edge
        const top = at.y + 36 + height < innerHeight ? at.y + 36 : at.y - height - 36;
        image.current.style.transform = `translate(${left}px, ${top}px) rotate(${tilt}deg)`;
      }
      frame = requestAnimationFrame(follow);
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const show = useCallback((next: string | null) => {
    if (next) setUrl(next);
    setOpen(Boolean(next));
  }, []);
  const hide = useCallback(() => setOpen(false), []);

  const node = url && (
    <img ref={image} src={url} alt="" referrerPolicy="no-referrer" className="peek" data-open={open || undefined} />
  );

  return { show, hide, node };
}
