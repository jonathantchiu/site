'use client';

import { useEffect, useRef, useState } from 'react';

const GLYPHS = '█▓▒░#@%&*+=-:.01';

// Text that decodes through dither glyphs when its parent row is hovered or
// focused. The real string is always in the DOM for assistive tech; the
// scrambled copy is aria-hidden and only shown while the effect runs.
export function Scramble({ text, active }: { text: string; active: boolean }) {
  const [out, setOut] = useState(text);
  const raf = useRef(0);

  useEffect(() => {
    if (!active) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const start = performance.now();
    const duration = 420;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const settled = Math.floor(p * text.length);
      let s = '';
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        s += i < settled || ch === ' ' ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      setOut(s);
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf.current);
      setOut(text);
    };
  }, [active, text]);

  return (
    <span className="relative inline-block">
      <span className={out === text ? '' : 'invisible'}>{text}</span>
      {out !== text ? (
        <span aria-hidden="true" className="absolute inset-0 whitespace-nowrap">
          {out}
        </span>
      ) : null}
    </span>
  );
}
