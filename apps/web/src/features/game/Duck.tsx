import { useEffect, useRef } from 'react';
import { prefersStill, useGaze } from '@/layout/useGaze';

export type Mood = 'waiting' | 'right' | 'wrong';

const BLINK_EVERY_MS = 3400;

/** The host of the game: watches the pointer, blinks, and reacts to each answer. */
export function Duck({ mood }: { mood: Mood }) {
  const face = useRef<SVGSVGElement>(null);
  const eye = useRef<SVGGElement>(null);
  const pupil = useRef<SVGCircleElement>(null);
  const glint = useRef<SVGCircleElement>(null);
  useGaze(face, [pupil, glint], 13);

  useEffect(() => {
    // the stylesheet cannot stop an animation started from code
    if (prefersStill()) return;
    const timer = setInterval(() => {
      eye.current?.animate?.([{ transform: 'scaleY(1)' }, { transform: 'scaleY(0.06)' }, { transform: 'scaleY(1)' }], {
        duration: 220,
        easing: 'ease-in-out',
      });
    }, BLINK_EVERY_MS);
    return () => clearInterval(timer);
  }, []);

  return (
    <svg ref={face} viewBox="0 0 400 440" aria-hidden="true" data-mood={mood} className="duck">
      <g className="duck-neck">
        <path
          d="M92 440C122 372 124 306 98 262 70 232 56 194 58 152 62 76 122 28 194 28c76 0 134 62 132 138-1 52-28 84-42 124-16 48 0 102 30 150z"
          fill="#fff"
        />
        <path d="M286 146c40-6 96 6 108 34 6 16-6 30-24 30h-92c-20 0-30-14-30-32 0-16 18-29 38-32z" fill="var(--beak)" />
        <g ref={eye} className="duck-eye">
          <ellipse cx="222" cy="130" rx="34" ry="40" fill="#f1f1ee" />
          <circle ref={pupil} cx="226" cy="132" r="18" fill="#111" />
          <circle ref={glint} cx="233" cy="124" r="5" fill="#fff" />
        </g>
        <path className="duck-brow" d="M190 74q34-14 68 4" stroke="#111" strokeWidth="12" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}
