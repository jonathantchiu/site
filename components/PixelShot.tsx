import { assetPath } from '@/lib/assetPath';

// A pixel-art screen grab served at native size and scaled up with
// nearest-neighbor, so every pixel stays a crisp square.
export function PixelShot({
  src,
  alt,
  width = 528,
  height = 180,
  priority = false,
  className = '',
}: {
  src: string;
  alt: string;
  width?: number | string;
  height?: number | string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <img
      src={assetPath(src)}
      alt={alt}
      width={Number(width)}
      height={Number(height)}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      className={`pixelated h-auto w-full border border-line bg-black ${className}`}
    />
  );
}
