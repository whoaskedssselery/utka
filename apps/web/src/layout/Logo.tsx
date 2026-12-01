import { useRef } from 'react';
import { useGaze } from './useGaze';

/** The duck's head: the mark of the product, also used as a duckling in the streak. */
export function DuckMark({ className, pupil }: { className?: string; pupil?: React.Ref<SVGCircleElement> }) {
  return (
    <svg viewBox="0 0 64 48" aria-hidden="true" className={className}>
      <circle className="duck-head" cx="24" cy="24" r="22" fill="var(--duck)" />
      <path d="M40 22h18a6 6 0 0 1 0 12H41z" fill="var(--beak)" />
      <circle ref={pupil} cx="29" cy="18" r="5" fill="#111" />
    </svg>
  );
}

export function Logo() {
  const svg = useRef<HTMLSpanElement>(null);
  const pupil = useRef<SVGCircleElement>(null);
  useGaze(svg, [pupil], 3);

  return (
    <span className="logo flex items-center gap-2.5">
      <span ref={svg} className="block">
        <DuckMark className="w-12 overflow-visible" pupil={pupil} />
      </span>
      <span className="logo-word text-3xl">утка</span>
    </span>
  );
}
