'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

// Full-screen WebGL hero. The name is drawn into an offscreen 2D canvas,
// sampled through a domain-warped "liquid" flow plus a ripple that follows
// the pointer, then quantized to 1-bit with an 8x8 Bayer matrix. Scrolling
// (or clicking) breaks it into blocks that fly apart: the dither explosion.
//
// The canvas renders at 1/PX of CSS resolution and is upscaled with
// image-rendering: pixelated, so every dither dot is a crisp PX-sized cell
// and the shader only shades a fraction of the screen's pixels.
// Phones drop to 2px cells: at 3px the name is too few cells tall to read.
const cellSize = (width: number) => (width < 640 ? 2 : 3);

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uMouseAmt;
uniform float uExplode;
uniform float uGlitch;
uniform float uSeed;
uniform sampler2D uText;
uniform vec3 uBg;
uniform vec3 uInk;
uniform vec3 uDim;
uniform vec3 uAccent;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
vec2 hash2(vec2 p) { float n = hash(p); return vec2(n, hash(p + n + 17.0)); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0; float a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
  return v;
}
float bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(0.5 * a) * 0.25 + bayer2(a); }

void main() {
  vec2 px = gl_FragCoord.xy;
  vec2 uv = px / uRes;
  float aspect = uRes.x / uRes.y;
  vec2 asp = vec2(aspect, 1.0);
  vec2 q = uv * asp;
  float t = uTime * 0.08;

  // Liquid: a slow domain warp over the whole frame.
  vec2 warp = vec2(fbm(q * 2.0 + vec2(t, -t)), fbm(q * 2.0 + vec2(-t, t) + 5.2)) - 0.5;

  // Pointer: a travelling ripple plus a lens that pulls toward the cursor.
  vec2 dm = (uv - uMouse / uRes) * asp;
  float d = length(dm);
  vec2 rdir = d > 0.0001 ? dm / d : vec2(0.0);
  float ripple = sin(d * 38.0 - uTime * 5.0) * exp(-d * 9.0) * uMouseAmt;
  vec2 lens = -rdir * exp(-d * d * 22.0) * 0.012 * uMouseAmt;
  // Text displacement stays small so the name reads at rest; the ripple
  // shows mostly as light rings in the background, not as warped letters.
  vec2 tuv = uv + warp * 0.004 + (rdir * ripple * 0.0025 + lens) / asp;

  // Explosion: blocks of cells sample a shifted window of the text, drift
  // outward from the center and drop out as the amount rises.
  float e = uExplode;
  float big = step(0.5, hash(floor(px / 24.0)));
  vec2 bsize = mix(vec2(8.0), vec2(16.0), big);
  vec2 bid = floor(px / bsize) + big * 101.0;
  vec2 r = hash2(bid) - 0.5;
  vec2 bc = (floor(px / bsize) + 0.5) * bsize / uRes;
  vec2 off = ((bc - 0.5) * 1.1 + r * 0.7) * e * e + r * e * 0.06;
  vec2 suv = tuv - off;

  // Glitch: rare, short bursts (driven from JS) that tear a few horizontal
  // slices far sideways, split the text into an accent ghost, and corrupt
  // a handful of blocks. Between bursts uGlitch is 0 and none of this runs.
  float gl = uGlitch;
  float bandH = mix(6.0, 28.0, hash(vec2(uSeed, 1.0)));
  float band = floor(px.y / bandH);
  float sliceOn = step(1.0 - 0.22 * gl, hash(vec2(band, uSeed)));
  float shift = (hash(vec2(band, uSeed + 1.0)) - 0.5) * 0.45 * gl;
  suv.x += shift * sliceOn;
  float split = 0.025 * gl * (hash(vec2(uSeed, 3.0)) > 0.5 ? 1.0 : -1.0);
  float inside = step(0.0, suv.x) * step(suv.x, 1.0) * step(0.0, suv.y) * step(suv.y, 1.0);
  float alive = step(hash(bid + 3.1), 1.0 - e * 0.8);
  float txt = texture2D(uText, suv).r * inside * alive;
  float ghost = texture2D(uText, suv + vec2(split, 0.0)).r * alive * gl;
  vec2 cell = floor(px / vec2(28.0, 7.0));
  float corrupt = step(1.0 - 0.035 * gl, hash(cell + uSeed * 7.0));

  // Background: sparse dithered clouds, brightest where the ripple passes.
  float field = fbm(q * 1.6 + warp * 1.5 + vec2(0.0, t * 2.0));
  field = smoothstep(0.42, 0.95, field) * 0.6;
  float vign = 1.0 - smoothstep(0.35, 1.05, length((uv - 0.5) * asp) * 0.95);
  field *= vign;
  float rip = max(ripple, 0.0) * 0.75;

  // Offset by half a step so a zero input never lights the matrix's 0 cell.
  float th = bayer8(px) + 0.5 / 64.0;
  float inkOn = step(th, txt);
  float dimOn = step(th, field) * (1.0 - inkOn);
  float ripOn = step(th, rip * (1.0 - txt)) * (1.0 - inkOn);
  float hot = exp(-d * d * 20.0) * uMouseAmt * 0.7 + step(hash(bid + 7.0), e * 0.55);

  vec3 inkCol = mix(uInk, uAccent, step(th, hot));
  vec3 col = uBg;
  col = mix(col, uDim, dimOn);
  col = mix(col, uAccent, ripOn);
  col = mix(col, uAccent, step(th, ghost) * (1.0 - inkOn));
  col = mix(col, inkCol, inkOn);
  // Corrupted blocks: a hard 1-bit stripe pattern, ink or accent.
  float stripe = step(0.5, fract(px.y * 0.5 + hash(cell) * 2.0));
  col = mix(col, mix(uInk, uAccent, step(0.5, hash(cell + 9.0))) * stripe + uBg * (1.0 - stripe), corrupt);
  gl_FragColor = vec4(col, 1.0);
}
`;

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.trim().replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];
}

function compile(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error(gl.getShaderInfoLog(shader));
    return null;
  }
  return shader;
}

// Draws the name, white on black, into `tc`. Sized so the longest line
// spans ~90% of the width without the block passing ~62% of the height.
function drawText(tc: HTMLCanvasElement, lines: string[], family: string) {
  const ctx = tc.getContext('2d');
  if (!ctx) return;
  const W = tc.width;
  const H = tc.height;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = 'alphabetic';
  if ('fontStretch' in ctx) (ctx as CanvasRenderingContext2D & { fontStretch: string }).fontStretch = 'expanded';

  const probe = 100;
  ctx.font = `900 ${probe}px ${family}`;
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const lineH = 0.86;
  let size = ((W * 0.9) / widest) * probe;
  size = Math.min(size, (H * 0.62) / (lines.length * lineH));
  ctx.font = `900 ${size}px ${family}`;

  const blockH = size * lineH * lines.length;
  const top = H * 0.5 - blockH / 2;
  const x = W * 0.05;

  // Two passes: a soft halo the dither turns into a gradient of dots, then
  // the crisp letterforms on top.
  ctx.fillStyle = '#fff';
  ctx.shadowColor = 'rgba(255,255,255,0.55)';
  ctx.shadowBlur = size * 0.3;
  lines.forEach((l, i) => ctx.fillText(l, x, top + size * lineH * (i + 1) - size * 0.06));
  ctx.shadowBlur = 0;
  lines.forEach((l, i) => ctx.fillText(l, x, top + size * lineH * (i + 1) - size * 0.06));
}

export function DitherHero({ lines, children }: { lines: string[]; children: ReactNode }) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gl, setGl] = useState(false);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const wakeRef = useRef<() => void>(() => {});

  useEffect(() => {
    pausedRef.current = paused;
    if (!paused) wakeRef.current();
  }, [paused]);

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;

    const ctx = canvas.getContext('webgl', {
      antialias: false,
      alpha: false,
      depth: false,
      powerPreference: 'low-power',
      preserveDrawingBuffer: false,
    });
    if (!ctx) return;
    const g = ctx;

    const vs = compile(g, g.VERTEX_SHADER, VERT);
    const fs = compile(g, g.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    const prog = g.createProgram()!;
    g.attachShader(prog, vs);
    g.attachShader(prog, fs);
    g.linkProgram(prog);
    if (!g.getProgramParameter(prog, g.LINK_STATUS)) return;
    g.useProgram(prog);

    const buf = g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER, buf);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const aPos = g.getAttribLocation(prog, 'aPos');
    g.enableVertexAttribArray(aPos);
    g.vertexAttribPointer(aPos, 2, g.FLOAT, false, 0, 0);

    const u = (n: string) => g.getUniformLocation(prog, n);
    const uRes = u('uRes');
    const uTime = u('uTime');
    const uMouse = u('uMouse');
    const uMouseAmt = u('uMouseAmt');
    const uExplode = u('uExplode');
    const uGlitch = u('uGlitch');
    const uSeed = u('uSeed');

    const css = getComputedStyle(document.documentElement);
    const color = (name: string, fallback: string) => hexToRgb(css.getPropertyValue(name) || fallback);
    g.uniform3fv(u('uBg'), color('--bg', '#0b0b0a'));
    g.uniform3fv(u('uInk'), color('--ink', '#ecebe4'));
    g.uniform3fv(u('uAccent'), color('--accent', '#1bb8d9'));
    g.uniform3fv(u('uDim'), hexToRgb('#3a3934'));
    g.uniform1i(u('uText'), 0);

    const tex = g.createTexture();
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, tex);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true);

    const textCanvas = document.createElement('canvas');
    const family = css.getPropertyValue('--font-display').trim() || 'sans-serif';
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    let PX = 3;
    let cols = 1;
    let rows = 1;
    let cssH = 1;

    const resize = () => {
      const rect = section.getBoundingClientRect();
      cssH = rect.height;
      PX = cellSize(rect.width);
      cols = Math.max(1, Math.ceil(rect.width / PX));
      rows = Math.max(1, Math.ceil(rect.height / PX));
      canvas.width = cols;
      canvas.height = rows;
      g.viewport(0, 0, cols, rows);
      textCanvas.width = cols * 2;
      textCanvas.height = rows * 2;
      drawText(textCanvas, lines.map((l) => l.toUpperCase()), family);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, textCanvas);
      g.uniform2f(uRes, cols, rows);
    };

    // Pointer state, in canvas cells with y up (gl_FragCoord's frame).
    const mouse = { x: 0, y: 0, tx: 0, ty: 0, amt: 0, tamt: 0, inside: false };
    let burst = 0;
    let nextGlitch = performance.now() + 1500;
    let glitchEnd = 0;
    let glitchAmp = 0;
    let seed = 0;
    let lastSeed = 0;
    let explode = 0;
    let lastMove = 0;

    const onMove = (e: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      const x = (e.clientX - rect.left) / PX;
      const y = (rect.bottom - e.clientY) / PX;
      mouse.inside = e.clientY >= rect.top && e.clientY <= rect.bottom;
      if (!mouse.amt) {
        mouse.x = x;
        mouse.y = y;
      }
      mouse.tx = x;
      mouse.ty = y;
      lastMove = performance.now();
      wake();
    };
    const onLeave = () => {
      mouse.inside = false;
    };
    const onDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest('a,button')) return;
      onMove(e);
      burst = 1;
      wake();
    };

    let raf = 0;
    let visible = true;
    let running = false;
    const start = performance.now();

    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - (lastFrame || now)) / 1000);
      lastFrame = now;

      const vel = Math.hypot(mouse.tx - mouse.x, mouse.ty - mouse.y);
      mouse.x += (mouse.tx - mouse.x) * 0.12;
      mouse.y += (mouse.ty - mouse.y) * 0.12;
      const idle = now - lastMove > 1800;
      mouse.tamt = mouse.inside ? Math.min(1.1, (idle ? 0.25 : 0.45) + vel * 0.04) : 0;
      mouse.amt += (mouse.tamt - mouse.amt) * 0.06;

      const scrollTarget = Math.min(1, Math.max(0, window.scrollY / (cssH * 0.85)));
      burst *= Math.pow(0.12, dt);

      // Glitch scheduler: a burst every 2.5–6s, 90–260ms long, re-seeded a
      // few times inside the burst so the tear jumps around. A fast flick
      // of the pointer across the hero also sets one off.
      if (now >= nextGlitch) {
        glitchEnd = now + 90 + Math.random() * 170;
        glitchAmp = 0.55 + Math.random() * 0.45;
        nextGlitch = glitchEnd + 2500 + Math.random() * 3500;
      }
      if (vel > 18 && mouse.inside && now > glitchEnd + 400) {
        glitchEnd = now + 140;
        glitchAmp = 1;
      }
      const glitch = now < glitchEnd ? glitchAmp : 0;
      if (glitch && now - lastSeed > 45) {
        seed = Math.floor(Math.random() * 1000);
        lastSeed = now;
      }
      g.uniform1f(uGlitch, glitch);
      g.uniform1f(uSeed, seed);
      const target = Math.min(1, scrollTarget + burst * 0.55);
      explode += (target - explode) * 0.14;

      g.uniform1f(uTime, (now - start) / 1000);
      g.uniform2f(uMouse, mouse.x, mouse.y);
      g.uniform1f(uMouseAmt, mouse.amt);
      g.uniform1f(uExplode, explode);
      g.drawArrays(g.TRIANGLES, 0, 3);

      if (!shown) {
        section.dataset.gl = 'on';
        shown = true;
      }
      if (visible && !pausedRef.current) raf = requestAnimationFrame(frame);
      else running = false;
    };
    let lastFrame = 0;
    let shown = false;

    const drawStill = () => {
      g.uniform1f(uTime, 14);
      g.uniform2f(uMouse, cols * 0.7, rows * 0.4);
      g.uniform1f(uMouseAmt, 0);
      g.uniform1f(uExplode, 0);
      g.uniform1f(uGlitch, 0);
      g.drawArrays(g.TRIANGLES, 0, 3);
      section.dataset.gl = 'on';
    };

    function wake() {
      if (reduced.matches) return;
      if (running || !visible || pausedRef.current) return;
      running = true;
      lastFrame = 0;
      raf = requestAnimationFrame(frame);
    }
    wakeRef.current = wake;

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
    });

    const ro = new ResizeObserver(() => {
      resize();
      if (reduced.matches || pausedRef.current || !running) drawStill();
    });

    const onVisibility = () => {
      visible = document.visibilityState === 'visible';
      if (visible) wake();
    };

    const onScroll = () => wake();

    const onLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(raf);
      delete section.dataset.gl;
    };

    let cancelled = false;
    // Wait for the display face, or the name would be drawn in a fallback.
    document.fonts.load(`900 100px ${family}`).finally(() => {
      if (cancelled) return;
      resize();
      setGl(true);
      if (reduced.matches) {
        drawStill();
        return;
      }
      ro.observe(section);
      io.observe(section);
      window.addEventListener('pointermove', onMove, { passive: true });
      section.addEventListener('pointerleave', onLeave);
      section.addEventListener('pointerdown', onDown);
      window.addEventListener('scroll', onScroll, { passive: true });
      document.addEventListener('visibilitychange', onVisibility);
      canvas.addEventListener('webglcontextlost', onLost);
      wake();
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      section.removeEventListener('pointerleave', onLeave);
      section.removeEventListener('pointerdown', onDown);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onLost);
      delete section.dataset.gl;
    };
  }, [lines]);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="hero-title"
      className="relative flex h-[100svh] min-h-[520px] cursor-crosshair select-none flex-col overflow-hidden"
    >
      <canvas ref={canvasRef} aria-hidden="true" className="hero-canvas absolute inset-0 h-full w-full" />
      {children}
      {gl ? (
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
          className="label absolute right-pad top-[calc(max(0.75rem,env(safe-area-inset-top))+3.5rem)] z-10 flex min-h-[44px] items-center gap-2 border border-line bg-bg/70 px-3 text-muted transition-colors hover:border-ink hover:text-ink"
        >
          <span aria-hidden="true" className="tabular">{paused ? '▶' : '❚❚'}</span>
          {paused ? 'Play Motion' : 'Pause Motion'}
        </button>
      ) : null}
    </section>
  );
}
