'use client';

import Link from 'next/link';
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { assetPath } from '@/lib/assetPath';

// The R7 custom firmware, shown on the real device.
//
// The section opens zoomed all the way into the detector's screen. When it
// scrolls into view the screen plays the firmware's real power-up: Mochi's
// startup animation, the home screen waiting for GPS, the GPS Connected box,
// then a drive from 0 to 67 mph with Mochi jogging, then running. The
// sequence runs on its own clock, so scrolling never cuts it short. A short
// scroll pulls the camera back to reveal the whole R7 with that screen on it.
//
// Before hydration, without JS, and under reduced motion, the device is
// shown once with the home screen on it and every caption as plain text.

const PHOTO = { src: '/projects/uniden/r7.webp', size: 1100 };
// Where the LCD sits in the 1100x1100 product photo, measured from its blue
// border: a rectangle sheared down to the right by the device's
// three-quarter angle (top and bottom edges both slope 0.09, about 5.1deg).
// The shear pivots on the rectangle's center, so the center stays put while
// the skew animates from flat (start of the zoom) to the photo's angle (end).
// `y`/`h` are the unsheared box; 2px of overscan on every side hides the
// photo's screen, which is painted black so no stock UI shows.
const LCD = { x: 212, y: 523, w: 448, h: 149, skew: 5.13, radius: 13 };
const LCD_CX = (LCD.x + LCD.w / 2) / PHOTO.size;
const LCD_CY = (LCD.y + LCD.h / 2) / PHOTO.size;

const STARTUP = { src: '/projects/uniden/hanami_startup.gif', ms: 4300 };
const HOME = '/projects/uniden/hanami_home_day.png';

// Every screen after the startup animation, rendered by running the release
// firmware in an emulator: 176 x 60 frames stacked top to bottom.
//   0: home, no GPS fix   1: GPS Connected   2: home, 0 mph
//   3 + (mph - 1) * 2 + f: home at 1..67 mph, gait frame f (0 or 1)
// The firmware jogs Mochi up to 60 mph and runs above it.
const DRIVE = { src: '/projects/uniden/hanami_drive.png', frames: 137, top: 67 };
// Milliseconds after the startup animation ends.
const T = { gps: 1600, ready: 3400, go: 4600, accel: 7000 };
// The firmware swaps gait frames on bit 12 of a 10 kHz timer: about 0.4 s.
const GAIT_MS = 410;

function driveFrame(t: number, now: number): number {
  if (t < T.gps) return 0;
  if (t < T.ready) return 1;
  if (t < T.go) return 2;
  const u = Math.min(1, (t - T.go) / T.accel);
  // Quick off the line, easing into cruise.
  const mph = Math.max(1, Math.round(DRIVE.top * (1 - (1 - u) * (1 - u))));
  return 3 + (mph - 1) * 2 + (Math.floor(now / GAIT_MS) % 2);
}

const CAPTIONS = {
  intro: 'Power on. Mochi runs in, says hi, and barks twice.',
  gps: 'GPS locks. Mochi sits and waits.',
  drive: 'Speed comes from GPS. Mochi jogs up to 60 mph and breaks into a run past it.',
  device: 'Custom firmware on a stock Uniden R7. Same detection, new screen.',
};
type Step = keyof typeof CAPTIONS;
const STEPS = Object.keys(CAPTIONS) as Step[];

const pct = (v: number) => `${(v / PHOTO.size) * 100}%`;

// Draws one 176 x 60 frame of the drive strip. A canvas, not a scaled
// background image, so a frame never shows a sliver of its neighbours.
function DriveCanvas({ frame }: { frame: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [strip, setStrip] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => setStrip(img);
    img.src = assetPath(DRIVE.src);
  }, []);

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx || !strip || frame < 0) return;
    ctx.drawImage(strip, 0, frame * 60, 176, 60, 0, 0, 176, 60);
  }, [strip, frame]);

  return (
    <canvas
      ref={canvas}
      width={176}
      height={60}
      className="pixelated absolute inset-0 h-full w-full"
      style={{ visibility: frame >= 0 && strip ? 'visible' : 'hidden' }}
    />
  );
}

type Screen = { kind: 'static' } | { kind: 'idle' } | { kind: 'intro' } | { kind: 'drive'; frame: number };

function Lcd({
  screen,
  onIntroLoad,
  skew = LCD.skew,
}: {
  screen: Screen;
  onIntroLoad?: () => void;
  skew?: number | MotionValue<number>;
}) {
  return (
    <motion.div
      className="absolute overflow-hidden bg-black"
      style={{
        left: pct(LCD.x),
        top: pct(LCD.y),
        width: pct(LCD.w),
        height: pct(LCD.h),
        skewY: skew,
        transformOrigin: '50% 50%',
        borderRadius: `${(LCD.radius / LCD.w) * 100}% / ${(LCD.radius / LCD.h) * 100}%`,
      }}
    >
      {screen.kind === 'static' && (
        <img
          src={assetPath(HOME)}
          alt=""
          width={528}
          height={180}
          decoding="async"
          className="pixelated absolute inset-0 h-full w-full"
        />
      )}
      {screen.kind === 'intro' && (
        // Mounted only for the intro, so the animation starts from its first
        // frame the moment the section comes into view.
        <img
          src={assetPath(STARTUP.src)}
          alt=""
          width={352}
          height={120}
          onLoad={onIntroLoad}
          className="pixelated absolute inset-0 h-full w-full"
        />
      )}
      {(screen.kind === 'intro' || screen.kind === 'drive') && (
        // Mounted during the intro so the strip is loaded before the drive.
        <DriveCanvas frame={screen.kind === 'drive' ? screen.frame : -1} />
      )}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(160deg,rgb(255_255_255/0.1),transparent_45%)]" />
    </motion.div>
  );
}

function Photo({ priority = false }: { priority?: boolean }) {
  return (
    <img
      src={assetPath(PHOTO.src)}
      srcSet={`${assetPath('/projects/uniden/r7-640.webp')} 640w, ${assetPath(PHOTO.src)} 1100w`}
      sizes="(max-width: 768px) 100vw, 1100px"
      alt="Uniden R7 radar detector running the Hanami Edition home screen"
      width={PHOTO.size}
      height={PHOTO.size}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      className="absolute inset-0 h-full w-full"
    />
  );
}

function Links() {
  return (
    <div className="flex flex-wrap gap-3">
      <Link
        href="/projects/uniden"
        className="label inline-flex min-h-[44px] items-center gap-3 border border-ink bg-bg/60 px-4 transition-colors hover:bg-ink hover:text-bg"
      >
        Read the Writeup <span aria-hidden="true">↗</span>
      </Link>
      <a
        href="https://github.com/jonathantchiu/uniden"
        className="label inline-flex min-h-[44px] items-center gap-3 bg-accent px-4 text-accent-ink transition-colors hover:bg-ink"
      >
        Firmware on GitHub <span aria-hidden="true">↗</span>
      </a>
    </div>
  );
}

function Heading({ index }: { index: number }) {
  return (
    <div>
      <p className="label flex gap-4 text-muted">
        <span className="tabular text-accent">{String(index + 1).padStart(2, '0')}</span>
        <span className="tabular">2026</span>
        <span>Custom Firmware</span>
      </p>
      <h3 className="display mt-3 text-[clamp(2.5rem,7vw,5.5rem)]" translate="no">
        Uniden R7
      </h3>
    </div>
  );
}

function StaticR7({ index }: { index: number }) {
  return (
    <article id="uniden" className="grid items-center gap-10 border-t border-line py-16 md:grid-cols-2 md:py-24">
      <div className="relative mx-auto aspect-square w-full max-w-[560px]">
        <Photo />
        <Lcd screen={{ kind: 'static' }} />
      </div>
      <div>
        <Heading index={index} />
        <ol className="mt-6 space-y-3">
          {Object.values(CAPTIONS).map((c, i) => (
            <li key={c} className="flex gap-3 text-ink/80">
              <span className="label tabular pt-1 text-accent">{String(i + 1).padStart(2, '0')}</span>
              {c}
            </li>
          ))}
        </ol>
        <div className="mt-8">
          <Links />
        </div>
      </div>
    </article>
  );
}

type Dims = { vw: number; vh: number; S: number; z0: number };

function measure(): Dims {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  // The device fills only the middle of its square photo, so the photo box
  // runs larger than the viewport's short side.
  const S = Math.min(vw * 1.1, vh * 1.15, 1100);
  const lcdW = (LCD.w / PHOTO.size) * S;
  const lcdH = (LCD.h / PHOTO.size) * S;
  return { vw, vh, S, z0: Math.min((0.88 * vw) / lcdW, (0.55 * vh) / lcdH) };
}

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outAt = (p: number) => ease(clamp01((p - 0.12) / 0.6));
// Zoom in log space so the pull-back feels even all the way out.
const zoomAt = (p: number, z0: number) => Math.exp(Math.log(z0) * (1 - outAt(p)));

function AnimatedR7({ index }: { index: number }) {
  const ref = useRef<HTMLElement>(null);
  const [d, setDims] = useState<Dims>(measure);
  const dims = useRef<Dims>(d);
  const [screen, setScreen] = useState<Screen>({ kind: 'idle' });
  const [driveStart, setDriveStart] = useState(0);
  const [out, setOut] = useState(false);
  const timer = useRef<number>(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });

  useEffect(() => {
    const onResize = () => {
      const next = measure();
      dims.current = next;
      setDims(next);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.clearTimeout(timer.current);
    };
  }, []);

  // Start Mochi's intro the first time the section is well into view.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setScreen((s) => (s.kind === 'idle' ? { kind: 'intro' } : s));
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -40% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const onIntroLoad = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setDriveStart(performance.now());
      setScreen({ kind: 'drive', frame: 0 });
    }, STARTUP.ms);
  };

  // Step through the drive frames on the clock, re-rendering only when the
  // frame changes. Keeps running at 67 mph once the drive is done.
  useEffect(() => {
    if (!driveStart) return;
    let raf = 0;
    let last = -1;
    const tick = (now: number) => {
      const f = driveFrame(now - driveStart, now);
      if (f !== last) {
        last = f;
        setScreen({ kind: 'drive', frame: f });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [driveStart]);

  useMotionValueEvent(scrollYProgress, 'change', (p) => {
    const isOut = p > 0.55;
    if (isOut !== out) setOut(isOut);
  });

  const scale = useTransform(scrollYProgress, (p) => zoomAt(p, dims.current.z0));
  // Start: LCD centered. End: whole device centered.
  const x = useTransform(scrollYProgress, (p) => (0.5 - LCD_CX) * dims.current.S * (1 - outAt(p)));
  const y = useTransform(scrollYProgress, (p) => (0.5 - LCD_CY) * dims.current.S * (1 - outAt(p)));
  // The tilt finishes before the device fades in, so the screen already sits
  // at the photo's angle once the bezel around it shows.
  const skew = useTransform(scrollYProgress, (p) => LCD.skew * ease(clamp01((p - 0.1) / 0.16)));
  const bodyOpacity = useTransform(scrollYProgress, (p) => clamp01((p - 0.24) / 0.2));

  const at: Step = out
    ? 'device'
    : screen.kind !== 'drive'
      ? 'intro'
      : screen.frame < 3
        ? 'gps'
        : 'drive';
  const caption = CAPTIONS[at];
  const step = STEPS.indexOf(at) + 1;

  return (
    <article ref={ref} id="uniden" className="relative -mx-pad border-t border-line" style={{ height: '240vh' }}>
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <motion.div
          className="absolute"
          style={{
            width: d.S,
            height: d.S,
            left: d.vw / 2 - d.S / 2,
            // Nudged down so the device clears the heading.
            top: d.vh / 2 - d.S / 2 + d.vh * 0.05,
            transformOrigin: `${LCD_CX * 100}% ${LCD_CY * 100}%`,
            scale,
            x,
            y,
          }}
        >
          <motion.div className="absolute inset-0" style={{ opacity: bodyOpacity }}>
            <Photo priority />
          </motion.div>
          <Lcd screen={screen} onIntroLoad={onIntroLoad} skew={skew} />
        </motion.div>

        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-6 px-pad pt-20">
          <div className="pointer-events-auto">
            <Heading index={index} />
          </div>
          <div className="pointer-events-auto hidden sm:block">
            <Links />
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-4 px-pad pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-end sm:justify-between">
          <p aria-hidden="true" className="max-w-[34ch] text-[clamp(1.1rem,2.2vw,1.6rem)] leading-snug">
            <span className="label tabular mr-3 align-middle text-accent">{String(step).padStart(2, '0')}</span>
            {caption}
          </p>
          <span aria-hidden="true" className="flex gap-1">
            {STEPS.map((_, k) => k + 1).map((i) => (
              <span key={i} className={`block h-1 w-6 ${i <= step ? 'bg-accent' : 'bg-line'}`} />
            ))}
          </span>
          <div className="pointer-events-auto sm:hidden">
            <Links />
          </div>
        </div>

        <ol className="sr-only">
          {Object.values(CAPTIONS).map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ol>
      </div>
    </article>
  );
}

export function R7Sequence({ index }: { index: number }) {
  const reduced = useReducedMotion();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Mount flag: the animated version needs the window size and must never
    // render on the server (it would ship opacity:0 layers into the HTML).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReady(true);
  }, []);

  if (!ready || reduced) return <StaticR7 index={index} />;
  return <AnimatedR7 index={index} />;
}
