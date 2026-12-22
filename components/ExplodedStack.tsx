'use client';

import Link from 'next/link';
import { motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'framer-motion';
import { useRef, useState } from 'react';
import { assetPath } from '@/lib/assetPath';
import type { Shot } from '@/lib/projects';
import { StackFly, type StackPose } from './StackFly';

// A project's screenshots stacked like the layers of an exploded-view
// drawing: tilted into isometric space and pulled apart along Z as the
// block scrolls through the viewport. Hover pushes them further apart.
// Each layer carries a leader line and a callout, like a parts diagram.
//
// Only transforms animate. The server render uses the "assembled" pose
// with no inline opacity, so a no-JS reader sees every screenshot.

function screenName(base: string): string {
  const raw = base.split('/').pop() ?? '';
  const words = raw.replace(/[-_]/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function Layer({
  shot,
  index,
  count,
  spread,
  aspect,
}: {
  shot: Shot;
  index: number;
  count: number;
  spread: MotionValue<number>;
  aspect: number;
}) {
  // Layer 0 is the top of the stack (the cover); it lifts the most.
  const depth = count - 1 - index;
  const z = useTransform(spread, (s) => depth * s);
  const lift = useTransform(spread, (s) => -depth * s * 0.15);

  return (
    <motion.div
      className="absolute inset-0 [transform-style:preserve-3d]"
      style={{ z, y: lift, zIndex: depth }}
    >
      <img
        src={assetPath(shot.pixel ? shot.base : `${shot.base}-480.webp`)}
        srcSet={
          shot.pixel
            ? undefined
            : `${assetPath(`${shot.base}-480.webp`)} 480w, ${assetPath(`${shot.base}-768.webp`)} 768w, ${assetPath(`${shot.base}-1200.webp`)} 1200w`
        }
        sizes={shot.pixel ? undefined : '(max-width: 640px) 80vw, 480px'}
        alt={index === 0 ? shot.alt : ''}
        width={shot.pixel ? shot.width : 480}
        height={shot.pixel ? shot.height : Math.round(480 / aspect)}
        loading="lazy"
        decoding="async"
        className={`h-full w-full border border-ink/20 bg-bg object-cover object-top shadow-[0_0_0_1px_rgb(0_0_0/0.6),24px_24px_0_rgb(0_0_0/0.35)] ${
          shot.pixel ? 'pixelated' : ''
        }`}
      />
      {/* Leader line + callout, drawn in the layer's own plane. */}
      <span
        aria-hidden="true"
        className="label pointer-events-none absolute left-full top-3 flex items-center gap-2 whitespace-nowrap pl-2 text-[0.6rem] text-ink/80"
      >
        <span className="block h-px w-8 bg-accent sm:w-14" />
        <span className="tabular text-accent">{String(index + 1).padStart(2, '0')}</span>
        {screenName(shot.base)}
      </span>
    </motion.div>
  );
}

export function ExplodedStack({
  slug,
  title,
  year,
  hook,
  stack,
  shots,
  index,
  headingLevel = 'h3',
}: {
  headingLevel?: 'h2' | 'h3';
  slug: string;
  title: string;
  year: string;
  hook: string;
  stack: string[];
  shots: Shot[];
  index: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [hover, setHover] = useState(false);
  const [pose, setPose] = useState<StackPose | null>(null);
  const wrap = useRef<HTMLButtonElement>(null);
  const stackEl = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });

  const layers = shots.slice(0, 4);
  const first = layers[0];
  const aspect = first ? first.width / first.height : 3 / 4;
  const portrait = aspect < 0.8;

  // Assembled at the edges of the viewport, fully exploded in the middle.
  const scrollSpread = useTransform(scrollYProgress, [0.1, 0.45, 0.65, 0.95], [0, 80, 80, 12]);
  const hoverSpread = useSpring(0, { stiffness: 160, damping: 18 });
  const spread = useTransform<number, number>(
    [scrollSpread, hoverSpread],
    ([s, h]) => (reduced ? 80 : s + h),
  );
  // A gentle tilt: enough to read as a stack, flat enough to read the screens.
  const rotX = useTransform(scrollYProgress, [0, 0.5, 1], reduced ? [42, 42, 42] : [50, 42, 36]);
  const rotZ = useTransform(scrollYProgress, [0, 0.5, 1], reduced ? [-26, -26, -26] : [-20, -26, -32]);

  const onEnter = () => {
    setHover(true);
    hoverSpread.set(40);
  };
  const onLeave = () => {
    setHover(false);
    hoverSpread.set(0);
  };

  // Where the stack sits right now: its layout box (transforms excluded),
  // its wrapper's perspective origin, and its live tilt and spread.
  const readPose = (): StackPose => {
    const w = wrap.current!.getBoundingClientRect();
    const el = stackEl.current!;
    return {
      box: { left: w.left + el.offsetLeft, top: w.top + el.offsetTop, width: el.offsetWidth, height: el.offsetHeight },
      origin: { x: w.left + w.width / 2, y: w.top + w.height / 2 },
      rotX: rotX.get(),
      rotZ: rotZ.get(),
      spread: spread.get(),
    };
  };

  const flip = index % 2 === 1;
  const Heading = headingLevel;

  return (
    <article
      ref={ref}
      className={`grid items-center gap-10 border-t border-line py-20 md:gap-6 md:py-32 ${
        flip ? 'md:grid-cols-[1fr_1.35fr] md:[&>*:first-child]:order-2' : 'md:grid-cols-[1.35fr_1fr]'
      }`}
    >
      <button
        type="button"
        ref={wrap}
        aria-label={`Expand ${title} screens`}
        aria-haspopup="dialog"
        onClick={() => setPose(readPose())}
        onPointerEnter={onEnter}
        onPointerLeave={onLeave}
        className="group relative flex cursor-zoom-in justify-center py-20 [perspective:2200px] focus-visible:outline-offset-[-8px] md:py-16"
      >
        <motion.div
          ref={stackEl}
          className="relative [transform-style:preserve-3d]"
          style={{
            // The copy in StackFly stands in for the stack while it's open.
            visibility: pose ? 'hidden' : undefined,
            width: portrait ? 'min(46vw, 215px)' : aspect > 2 ? 'min(78vw, 460px)' : 'min(70vw, 400px)',
            aspectRatio: `${aspect}`,
            rotateX: rotX,
            rotateZ: rotZ,
          }}
        >
          {layers.map((shot, i) => (
            <Layer key={shot.base} shot={shot} index={i} count={layers.length} spread={spread} aspect={aspect} />
          ))}
        </motion.div>
        <span
          aria-hidden="true"
          className="label pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 border border-line bg-bg/80 px-3 py-1.5 text-muted transition-colors group-hover:border-accent group-hover:text-accent"
        >
          Expand ⤢
        </span>
      </button>
      {pose && (
        <StackFly
          title={title}
          shots={layers}
          names={layers.map((s) => screenName(s.base))}
          pose={pose}
          livePose={readPose}
          reduced={!!reduced}
          onClosed={(byKey) => {
            setPose(null);
            if (byKey) wrap.current?.focus({ preventScroll: true });
          }}
        />
      )}

      <div className="relative z-10 min-w-0">
        <p className="label flex gap-4 text-muted">
          <span className="tabular text-accent">{String(index + 1).padStart(2, '0')}</span>
          <span className="tabular">{year}</span>
          <span>{layers.length} Layers</span>
        </p>
        <Heading className="display mt-4 text-[clamp(2.75rem,6vw,6rem)]">
          <Link
            href={`/projects/${slug}`}
            onPointerEnter={onEnter}
            onPointerLeave={onLeave}
            onFocus={onEnter}
            onBlur={onLeave}
            className="inline-block decoration-accent decoration-[0.06em] underline-offset-[0.12em] hover:text-accent hover:underline focus-visible:text-accent"
          >
            {title}
            <span className="sr-only"> — Read the Writeup</span>
          </Link>
        </Heading>
        <p className="mt-5 max-w-[38ch] text-lg text-ink/85">{hook}</p>
        <ul className="mt-6 flex flex-wrap gap-2" aria-label={`${title} stack`}>
          {stack.map((tech) => (
            <li key={tech} translate="no" className="label border border-line px-2 py-1 text-muted">
              {tech}
            </li>
          ))}
        </ul>
        <Link
          href={`/projects/${slug}`}
          onPointerEnter={onEnter}
          onPointerLeave={onLeave}
          className="label mt-8 inline-flex min-h-[44px] items-center gap-3 border border-ink px-4 transition-colors hover:bg-ink hover:text-bg"
          aria-label={`Read the ${title} writeup`}
        >
          Read the Writeup <span aria-hidden="true">{hover ? '→' : '↗'}</span>
        </Link>
      </div>
    </article>
  );
}
