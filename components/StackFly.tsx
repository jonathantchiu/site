'use client';

import { animate, motion, useMotionValue, useTransform, type MotionValue } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { assetPath } from '@/lib/assetPath';
import type { Shot } from '@/lib/projects';

// Click-to-expand for an exploded stack. A copy of the stack is laid over
// the page in exactly the pose it had when clicked (same tilt, same spread,
// same spot on screen). One progress value `t` then runs 0 -> 1: the tilt
// and spread flatten out, the layers slide apart into a grid sized to the
// window and scale up, and the page darkens behind them. Closing runs `t`
// back to 0, landing on the stack's live pose, and the copy goes away.

export type StackPose = {
  /** The stack's untransformed layout box, in viewport pixels. */
  box: { left: number; top: number; width: number; height: number };
  /** Perspective origin of the stack's wrapper, in viewport pixels. */
  origin: { x: number; y: number };
  rotX: number;
  rotZ: number;
  spread: number;
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const SPRING = { type: 'spring', stiffness: 150, damping: 24, mass: 1 } as const;

type Cell = { x: number; y: number };

// Biggest grid of `n` equal cells that fits the window, with room under
// each cell for its caption.
function layout(n: number, w: number, h: number, vw: number, vh: number) {
  const gap = Math.max(16, vw * 0.02);
  const cap = 32;
  const availW = vw * 0.9;
  const availH = vh * 0.82;
  let best = { s: 0, cols: 1, rows: n };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const s = Math.min(
      (availW - gap * (cols - 1)) / cols / w,
      (availH - (gap + cap) * (rows - 1) - cap) / rows / h,
    );
    if (s > best.s) best = { s, cols, rows };
  }
  const { s, cols, rows } = best;
  const cw = w * s;
  const ch = h * s + cap;
  const cells: Cell[] = [];
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols);
    // Center a short last row.
    const inRow = r === rows - 1 ? n - cols * (rows - 1) : cols;
    const c = i % cols;
    const rowW = inRow * cw + (inRow - 1) * gap;
    cells.push({
      x: -rowW / 2 + cw / 2 + c * (cw + gap),
      y: -(rows * ch + (rows - 1) * gap) / 2 + ch / 2 + r * (ch + gap) - cap / 2,
    });
  }
  return { s, cells };
}

function FlyLayer({
  shot,
  index,
  count,
  t,
  from,
  cell,
  scale,
  name,
}: {
  shot: Shot;
  index: number;
  count: number;
  t: MotionValue<number>;
  from: React.MutableRefObject<StackPose>;
  cell: Cell;
  scale: number;
  name: string;
}) {
  const depth = count - 1 - index;
  const x = useTransform(t, (v) => cell.x * v);
  const y = useTransform(t, (v) => lerp(-depth * from.current.spread * 0.15, cell.y, v));
  const z = useTransform(t, (v) => depth * from.current.spread * (1 - v));
  const s = useTransform(t, (v) => lerp(1, scale, v));
  const callout = useTransform(t, (v) => 1 - clamp01(v * 4));
  const caption = useTransform(t, (v) => clamp01((v - 0.75) / 0.25));

  return (
    <motion.div
      className="absolute inset-0 [transform-style:preserve-3d]"
      style={{ x, y, z, scale: s, zIndex: depth }}
      onClick={(e) => e.stopPropagation()}
    >
      <img
        src={assetPath(shot.pixel ? shot.base : `${shot.base}-1200.webp`)}
        alt={shot.alt}
        width={shot.width}
        height={shot.height}
        decoding="async"
        className={`h-full w-full border border-ink/20 bg-bg object-cover object-top shadow-[0_0_0_1px_rgb(0_0_0/0.6),24px_24px_0_rgb(0_0_0/0.35)] ${
          shot.pixel ? 'pixelated' : ''
        }`}
      />
      <motion.span
        aria-hidden="true"
        style={{ opacity: callout }}
        className="label pointer-events-none absolute left-full top-3 flex items-center gap-2 whitespace-nowrap pl-2 text-[0.6rem] text-ink/80"
      >
        <span className="block h-px w-8 bg-accent sm:w-14" />
        <span className="tabular text-accent">{String(index + 1).padStart(2, '0')}</span>
        {name}
      </motion.span>
      {/* Caption under the flat screen, counter-scaled to stay label-sized. */}
      <motion.span
        aria-hidden="true"
        style={{ opacity: caption, fontSize: `${0.65 / scale}rem`, paddingTop: `${10 / scale}px` }}
        className="label pointer-events-none absolute left-0 top-full flex gap-[0.8em] whitespace-nowrap text-ink/80"
      >
        <span className="tabular text-accent">{String(index + 1).padStart(2, '0')}</span>
        {name}
      </motion.span>
    </motion.div>
  );
}

export function StackFly({
  title,
  shots,
  names,
  pose,
  livePose,
  reduced,
  onClosed,
}: {
  title: string;
  shots: Shot[];
  names: string[];
  /** Pose at the moment of the click. */
  pose: StackPose;
  /** Reads the stack's pose again, for the trip back. */
  livePose: () => StackPose;
  reduced: boolean;
  /** `byKey`: closed from the keyboard, so focus should go back to the stack. */
  onClosed: (byKey: boolean) => void;
}) {
  const t = useMotionValue(0);
  const from = useRef<StackPose>(pose);
  const closing = useRef(false);
  const dialog = useRef<HTMLDivElement>(null);
  const [view] = useState(() => ({ vw: window.innerWidth, vh: window.innerHeight }));
  const { box } = pose;
  const { s, cells } = layout(shots.length, box.width, box.height, view.vw, view.vh);
  const cx = view.vw / 2;
  const cy = view.vh / 2;

  const left = useTransform(t, (v) => lerp(from.current.box.left, cx - box.width / 2, v));
  const top = useTransform(t, (v) => lerp(from.current.box.top, cy - box.height / 2, v));
  const rotateX = useTransform(t, (v) => from.current.rotX * (1 - v));
  const rotateZ = useTransform(t, (v) => from.current.rotZ * (1 - v));
  const perspectiveOrigin = useTransform(
    t,
    (v) => `${lerp(from.current.origin.x, cx, v)}px ${lerp(from.current.origin.y, cy, v)}px`,
  );
  const shade = useTransform(t, (v) => clamp01(v) * 0.88);
  const hint = useTransform(t, (v) => clamp01((v - 0.8) / 0.2));

  const close = (byKey = false) => {
    if (closing.current) return;
    closing.current = true;
    // Land on wherever the stack is now.
    from.current = livePose();
    if (reduced) return onClosed(byKey);
    animate(t, 0, { ...SPRING, stiffness: 190, damping: 28, restDelta: 0.002, onComplete: () => onClosed(byKey) });
  };

  useEffect(() => {
    dialog.current?.focus({ preventScroll: true });
    const controls = reduced ? (t.set(1), null) : animate(t, 1, SPRING);

    const root = document.documentElement;
    const prev = { overflow: root.style.overflow, pad: root.style.paddingRight };
    const bar = window.innerWidth - root.clientWidth;
    root.style.overflow = 'hidden';
    if (bar > 0) root.style.paddingRight = `${bar}px`;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(true);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      controls?.stop();
      window.removeEventListener('keydown', onKey);
      root.style.overflow = prev.overflow;
      root.style.paddingRight = prev.pad;
    };
    // Runs once per open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return createPortal(
    <div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-label={`${title} screens`}
      tabIndex={-1}
      className="fixed inset-0 z-[100] cursor-zoom-out outline-none"
      onClick={() => close()}
    >
      <motion.div className="absolute inset-0 bg-black" style={{ opacity: shade }} />
      <motion.div
        className="pointer-events-none absolute inset-0"
        style={{ perspective: 2200, perspectiveOrigin }}
      >
        <motion.div
          className="pointer-events-auto absolute cursor-default [transform-style:preserve-3d]"
          style={{ left, top, width: box.width, height: box.height, rotateX, rotateZ }}
        >
          {shots.map((shot, i) => (
            <FlyLayer
              key={shot.base}
              shot={shot}
              index={i}
              count={shots.length}
              t={t}
              from={from}
              cell={cells[i]}
              scale={s}
              name={names[i]}
            />
          ))}
        </motion.div>
      </motion.div>
      <motion.p
        style={{ opacity: hint }}
        className="label pointer-events-none absolute inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] text-center text-muted"
      >
        {title} · Click anywhere to close
      </motion.p>
      <button type="button" onClick={() => close(true)} className="sr-only focus:not-sr-only focus:absolute focus:right-pad focus:top-5 focus:label focus:border focus:border-ink focus:px-4 focus:py-3">
        Close
      </button>
    </div>,
    document.body,
  );
}
