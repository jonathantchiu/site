import { assetPath } from '@/lib/assetPath';

const WIDTHS = [480, 768, 1200];

// iPhone frame overlay (public/frames/iphone.webp), cut from an 880 x 1822
// render. Its screen and Dynamic Island are transparent; the numbers below
// place the screenshot under that hole.
const PHONE = {
  w: 880,
  h: 1822,
  screen: { x: 36, y: 30, w: 808, h: 1761, r: 118 },
};

export const PHONE_BG = '#fff4f2';

export function PhoneFrame({
  img,
  bg = PHONE_BG,
  priority = false,
  width = `min(100%, 360px, calc(80svh * ${PHONE.w} / ${PHONE.h}))`,
  className = 'mt-6',
}: {
  img: React.ReactNode;
  bg?: string;
  priority?: boolean;
  width?: string;
  className?: string;
}) {
  const { screen: s } = PHONE;
  const pctX = (v: number) => `${(v / PHONE.w) * 100}%`;
  const pctY = (v: number) => `${(v / PHONE.h) * 100}%`;
  return (
    <div
      className={`relative mx-auto ${className}`}
      style={{ aspectRatio: `${PHONE.w} / ${PHONE.h}`, width }}
    >
      {/* Screen. The screenshots skip the status bar, so they fit the width
          and sit at the bottom; the strip left on top, under the island, takes
          the app's background color. 2px of overscan hides under the bezel. */}
      <div
        className="absolute flex flex-col justify-end overflow-hidden"
        style={{
          left: pctX(s.x - 2),
          top: pctY(s.y - 2),
          width: pctX(s.w + 4),
          height: pctY(s.h + 4),
          borderRadius: `${((s.r + 2) / (s.w + 4)) * 100}% / ${((s.r + 2) / (s.h + 4)) * 100}%`,
          background: bg,
        }}
      >
        {img}
      </div>
      <img
        src={assetPath('/frames/iphone.webp')}
        alt=""
        width={720}
        height={1491}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        className="pointer-events-none absolute inset-0 !mt-0 h-full w-full select-none"
      />
    </div>
  );
}

export function Screenshot({
  base,
  alt,
  className = '',
  width = 768,
  height = 1024,
  priority = false,
  device,
  bg = PHONE_BG,
}: {
  base: string;
  alt: string;
  className?: string;
  width?: number | string;
  height?: number | string;
  priority?: boolean;
  /** "phone" draws the screenshot inside an iPhone frame. */
  device?: 'phone';
  /** Fill for the status-bar strip above a phone screenshot. */
  bg?: string;
}) {
  const srcSet = WIDTHS.map((w) => `${assetPath(`${base}-${w}.webp`)} ${w}w`).join(', ');

  if (device === 'phone') {
    return (
      <PhoneFrame
        bg={bg}
        priority={priority}
        img={
          <img
            src={assetPath(`${base}-768.webp`)}
            srcSet={srcSet}
            sizes="360px"
            alt={alt}
            width={Number(width)}
            height={Number(height)}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : undefined}
            decoding="async"
            className="!mt-0 block h-auto w-full"
          />
        }
      />
    );
  }

  return (
    <img
      src={assetPath(`${base}-768.webp`)}
      srcSet={srcSet}
      sizes="(max-width: 768px) 100vw, 768px"
      alt={alt}
      width={Number(width)}
      height={Number(height)}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      className={`h-auto w-full max-h-[70vh] border border-line bg-[#111] object-contain ${className}`}
    />
  );
}
