import { useEffect, useRef, useState } from 'react';

const SMALLEST_THUMB = 36;

interface Page {
  page: number;
  view: number;
  scrolled: number;
  track: number;
}

export function thumbGeometry({ page, view, scrolled, track }: Page): { height: number; top: number } | null {
  const room = page - view;
  if (room <= 1) return null;
  const height = Math.max(SMALLEST_THUMB, (view / page) * track);
  return { height, top: (Math.min(scrolled, room) / room) * (track - height) };
}

/**
 * The page scrollbar drawn the macOS way: thin, over the content, gone when idle. It only stands in
 * for the pointer: the page still scrolls natively, so keyboard, wheel and touch are untouched.
 */
export function MacScrollbar() {
  const [mouse] = useState(() => typeof matchMedia === 'function' && matchMedia('(pointer: fine)').matches);
  return mouse ? <Overlay /> : null;
}

function Overlay() {
  const track = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = track.current!;
    const knob = thumb.current!;
    const root = document.documentElement;
    let idle: ReturnType<typeof setTimeout>;
    let grabbed: { y: number; scrolled: number } | null = null;

    const measure = () => ({
      page: root.scrollHeight,
      view: root.clientHeight,
      scrolled: window.scrollY,
      track: bar.clientHeight,
    });
    const draw = () => {
      const shape = thumbGeometry(measure());
      bar.style.visibility = shape ? 'visible' : 'hidden';
      if (!shape) return;
      knob.style.height = `${shape.height}px`;
      knob.style.transform = `translateY(${shape.top}px)`;
    };
    const wake = () => {
      draw();
      bar.dataset.show = '';
      clearTimeout(idle);
      idle = setTimeout(() => delete bar.dataset.show, 900);
    };
    /** page pixels moved by one pixel of the thumb */
    const ratio = () => (root.scrollHeight - root.clientHeight) / (bar.clientHeight - knob.offsetHeight);

    const down = (event: PointerEvent) => {
      event.preventDefault();
      if (event.target !== knob) {
        const offset = event.clientY - bar.getBoundingClientRect().top - knob.offsetHeight / 2;
        window.scrollTo(0, offset * ratio());
      }
      grabbed = { y: event.clientY, scrolled: window.scrollY };
      bar.setPointerCapture(event.pointerId);
      bar.dataset.drag = '';
    };
    const move = (event: PointerEvent) => {
      if (grabbed) window.scrollTo(0, grabbed.scrolled + (event.clientY - grabbed.y) * ratio());
    };
    const up = () => {
      grabbed = null;
      delete bar.dataset.drag;
    };

    root.classList.add('mac-scroll');
    addEventListener('scroll', wake, { passive: true });
    addEventListener('resize', draw);
    bar.addEventListener('pointerdown', down);
    bar.addEventListener('pointermove', move);
    bar.addEventListener('lostpointercapture', up);
    const watcher = new ResizeObserver(draw);
    watcher.observe(document.body);

    return () => {
      root.classList.remove('mac-scroll');
      removeEventListener('scroll', wake);
      removeEventListener('resize', draw);
      bar.removeEventListener('pointerdown', down);
      bar.removeEventListener('pointermove', move);
      bar.removeEventListener('lostpointercapture', up);
      watcher.disconnect();
      clearTimeout(idle);
    };
  }, []);

  return (
    <div ref={track} aria-hidden="true" className="scroll-track">
      <div ref={thumb} className="scroll-thumb" />
    </div>
  );
}
